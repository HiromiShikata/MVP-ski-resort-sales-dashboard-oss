import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUserView } from "../../../domain/auth-user";
import type { LoginFailure } from "../../domain/login-result";
import { useLogin } from "./useLogin";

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

function useLoginUnderTest(onLoggedIn: (user: AuthUserView) => void) {
  resetRenderCursor();
  return useLogin(onLoggedIn);
}

const fetchCases: { name: string; respond: () => Promise<Response>; failure: LoginFailure }[] = [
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
  {
    name: "unauthorized 401",
    respond: () => Promise.resolve(new Response(null, { status: 401 })),
    failure: "invalid_credentials",
  },
];

describe("useLogin", () => {
  beforeEach(() => {
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(fetchCases)("maps a $name from the login request to a failure without calling onLoggedIn", async (testCase) => {
    vi.stubGlobal("fetch", vi.fn(testCase.respond));
    const onLoggedIn = vi.fn();
    const hook = useLoginUnderTest(onLoggedIn);

    await hook.submit("login-1", "password-1");

    const after = useLoginUnderTest(onLoggedIn);
    expect(after.failure).toBe(testCase.failure);
    expect(after.submitting).toBe(false);
    expect(onLoggedIn).not.toHaveBeenCalled();
  });

  it("clears a previous failure when the next submit succeeds", async () => {
    const user: AuthUserView = { id: "user-1", loginId: "login-1", displayName: "利用者" };
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(null, { status: 500 }))
        .mockResolvedValueOnce(new Response(JSON.stringify({ user }), { status: 200 })),
    );
    const onLoggedIn = vi.fn();
    const hook = useLoginUnderTest(onLoggedIn);

    await hook.submit("login-1", "password-1");
    expect(useLoginUnderTest(onLoggedIn).failure).toBe("communication_failed");

    await hook.submit("login-1", "password-1");
    const after = useLoginUnderTest(onLoggedIn);
    expect(after.failure).toBeNull();
    expect(onLoggedIn).toHaveBeenCalledWith(user);
  });

  it("sets submitting and no failure while the request is in flight, then records a server failure", async () => {
    let finishRequest: (response: Response) => void = () => undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>((resolve) => (finishRequest = resolve))),
    );
    const hook = useLoginUnderTest(vi.fn());
    const pending = hook.submit("login-1", "password-1");

    const during = useLoginUnderTest(vi.fn());
    expect(during.submitting).toBe(true);
    expect(during.failure).toBeNull();

    finishRequest(new Response(null, { status: 500 }));
    await pending;
    expect(useLoginUnderTest(vi.fn()).failure).toBe("communication_failed");
  });
});
