import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionState } from "../../domain/session-state";
import { useCurrentSession } from "./useCurrentSession";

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
  useEffect(effect: () => void) {
    effect();
  },
}));

function useSessionUnderTest() {
  resetRenderCursor();
  return useCurrentSession();
}

function currentSession(): SessionState {
  return reactState.slots[0].value as SessionState;
}

const user = { id: "user-1", loginId: "login-1", displayName: "利用者" };

const sessionCases: { name: string; respond: () => Promise<Response>; session: SessionState }[] = [
  {
    name: "network rejection",
    respond: () => Promise.reject(new TypeError("Failed to fetch")),
    session: { kind: "failed" },
  },
  {
    name: "server error 500",
    respond: () => Promise.resolve(new Response(null, { status: 500 })),
    session: { kind: "failed" },
  },
  {
    name: "unauthorized 401",
    respond: () => Promise.resolve(new Response(null, { status: 401 })),
    session: { kind: "anonymous" },
  },
  {
    name: "signed in user",
    respond: () => Promise.resolve(Response.json({ user })),
    session: { kind: "authenticated", user },
  },
];

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("useCurrentSession", () => {
  beforeEach(() => {
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(sessionCases)("resolves the session to $session.kind on $name", async (testCase) => {
    vi.stubGlobal("fetch", vi.fn(testCase.respond));

    useSessionUnderTest();
    await flushMicrotasks();

    expect(currentSession()).toEqual(testCase.session);
  });

  it("starts in the checking state before the session request settles", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));

    useSessionUnderTest();

    expect(currentSession()).toEqual({ kind: "checking" });
  });
});
