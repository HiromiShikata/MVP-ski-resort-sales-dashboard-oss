import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSalesRegistrationStatus } from "./useSalesRegistrationStatus";

const reactState = vi.hoisted(() => ({ slots: [] as { value: unknown }[], cursor: 0 }));

function resetRenderCursor(): void {
  reactState.cursor = 0;
}

vi.mock("react", () => ({
  useState<T>(initial: T) {
    const index = reactState.cursor++;
    if (reactState.slots[index] === undefined) reactState.slots[index] = { value: initial };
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

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

function useReadStatus(enabled: boolean) {
  resetRenderCursor();
  return useSalesRegistrationStatus(enabled);
}

describe("useSalesRegistrationStatus", () => {
  beforeEach(() => {
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => vi.unstubAllGlobals());

  it("stays loading and does not request while disabled", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect(useReadStatus(false)).toBe("loading");
    await flushMicrotasks();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(reactState.slots[0]?.value).toBe("loading");
  });

  it.each([
    { name: "registered", response: Response.json({ registered: true }), expected: "registered" },
    { name: "not registered", response: Response.json({ registered: false }), expected: "none" },
    { name: "invalid body", response: Response.json({ registered: "yes" }), expected: "unknown" },
    { name: "not ok", response: new Response("", { status: 500 }), expected: "unknown" },
  ] as const)("maps the $name response and makes exactly one request", async ({ response, expected }) => {
    const fetchMock = vi.fn(() => Promise.resolve(response));
    vi.stubGlobal("fetch", fetchMock);

    expect(useReadStatus(true)).toBe("loading");
    await flushMicrotasks();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/00000000-0000-4000-8000-000000000000/api/sales-registration-status", { credentials: "same-origin" });
    expect(reactState.slots[0]?.value).toBe(expected);
  });

  it("maps a network failure to unknown", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("network"))));

    useReadStatus(true);
    await flushMicrotasks();

    expect(reactState.slots[0]?.value).toBe("unknown");
  });
});
