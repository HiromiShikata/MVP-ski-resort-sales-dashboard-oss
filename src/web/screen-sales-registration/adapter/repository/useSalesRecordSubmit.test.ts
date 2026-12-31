import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SalesRegistrationMessage } from "../../domain/sales-registration";
import { useSalesRecordSubmit } from "./useSalesRecordSubmit";

const reactState = vi.hoisted(() => ({ slots: [] as { value: unknown }[], cursor: 0 }));

function resetRenderCursor(): void {
  reactState.cursor = 0;
}

vi.mock("react", () => ({
  useState<T>(initial: T) {
    const index = reactState.cursor;
    reactState.cursor += 1;
    if (reactState.slots[index] === undefined) reactState.slots[index] = { value: initial };
    const slot = reactState.slots[index];
    const setValue = (next: T | ((previous: T) => T)) => {
      slot.value = typeof next === "function" ? (next as (previous: T) => T)(slot.value as T) : next;
    };
    return [slot.value as T, setValue] as const;
  },
  useCallback<T extends (...args: never[]) => unknown>(callback: T) {
    return callback;
  },
}));

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

function useSubmitUnderTest(): ReturnType<typeof useSalesRecordSubmit> {
  resetRenderCursor();
  return useSalesRecordSubmit();
}

function currentSubmitState(): { message: SalesRegistrationMessage; submitting: boolean } {
  return { message: reactState.slots[0]?.value as SalesRegistrationMessage, submitting: reactState.slots[1]?.value as boolean };
}

describe("useSalesRecordSubmit", () => {
  beforeEach(() => {
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    { name: "successful response", respond: () => Promise.resolve(Response.json({ registeredCount: 2 })), expected: { message: { kind: "success", lines: ["2件の売上を登録しました"] }, result: true } },
    { name: "non-OK response", respond: () => Promise.resolve(new Response(JSON.stringify({ messages: ["入力エラー"] }), { status: 400, headers: { "Content-Type": "application/json" } })), expected: { message: { kind: "error", lines: ["入力エラー"] }, result: false } },
    { name: "network error", respond: () => Promise.reject(new Error("network")), expected: { message: { kind: "error", lines: ["通信に失敗しました。時間をおいて再度お試しください"] }, result: false } },
  ])("returns the expected submit state for a $name", async ({ respond, expected }) => {
    const fetchMock = vi.fn(respond);
    vi.stubGlobal("fetch", fetchMock);
    const hook = useSubmitUnderTest();

    expect(currentSubmitState()).toEqual({ message: null, submitting: false });
    expect(await hook.submit("body", "application/json")).toBe(expected.result);
    await flushMicrotasks();

    expect(currentSubmitState()).toEqual({ message: expected.message, submitting: false });
    expect(fetchMock).toHaveBeenCalledWith("/00000000-0000-4000-8000-000000000000/api/sales-records", { method: "POST", headers: { "Content-Type": "application/json" }, body: "body", credentials: "same-origin" });
  });
});
