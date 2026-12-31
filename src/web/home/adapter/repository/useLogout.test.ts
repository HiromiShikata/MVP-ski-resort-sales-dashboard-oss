import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LogoutFailure } from "../../domain/logout-failure";
import { useLogout } from "./useLogout";

const reactState = vi.hoisted(() => ({ slots: [] as { value: unknown }[], cursor: 0 }));

function resetRenderCursor(): void {
  reactState.cursor = 0;
}

vi.mock("react", () => ({
  useState<T>(initial: T) {
    const index = reactState.cursor;
    reactState.cursor += 1;
    if (reactState.slots[index] === undefined) {
      reactState.slots[index] = { value: initial };
    }
    const slot = reactState.slots[index];
    const setValue = (next: T | ((previous: T) => T)) => {
      slot.value = typeof next === "function" ? (next as (previous: T) => T)(slot.value as T) : next;
    };
    return [slot.value as T, setValue] as const;
  },
}));

function useLogoutUnderTest(onLoggedOut: () => void) {
  resetRenderCursor();
  return useLogout(onLoggedOut);
}

const failureCases: { name: string; respond: () => Promise<Response>; failure: LogoutFailure }[] = [
  {
    name: "network rejection",
    respond: () => Promise.reject(new TypeError("Failed to fetch")),
    failure: "communication_failed",
  },
  {
    name: "server error 500",
    respond: () => Promise.resolve(new Response(null, { status: 500 })),
    failure: "communication_failed",
  },
];

describe("useLogout", () => {
  beforeEach(() => {
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(failureCases)("keeps the user on home and sets the failure on $name", async (testCase) => {
    vi.stubGlobal("fetch", vi.fn(testCase.respond));
    const onLoggedOut = vi.fn();
    const hook = useLogoutUnderTest(onLoggedOut);

    await hook.logout();

    expect(onLoggedOut).not.toHaveBeenCalled();
    expect(useLogoutUnderTest(vi.fn()).failure).toBe(testCase.failure);
  });

  it("calls onLoggedOut and leaves no failure when the logout succeeds", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(null, { status: 200 }))));
    const onLoggedOut = vi.fn();
    const hook = useLogoutUnderTest(onLoggedOut);

    await hook.logout();

    expect(onLoggedOut).toHaveBeenCalledTimes(1);
    expect(useLogoutUnderTest(vi.fn()).failure).toBeNull();
  });
});
