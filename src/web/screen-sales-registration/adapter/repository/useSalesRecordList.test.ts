import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SalesRecordListState } from "./useSalesRecordList";
import { useSalesRecordList } from "./useSalesRecordList";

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
  useEffect(effect: () => void) {
    effect();
  },
}));

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

function useListUnderTest(): SalesRecordListState {
  resetRenderCursor();
  const { records, loadError } = useSalesRecordList("facility/a");
  return { records, loadError };
}

function useEmptyListUnderTest(): SalesRecordListState {
  resetRenderCursor();
  const { records, loadError } = useSalesRecordList("");
  return { records, loadError };
}

function currentList(): SalesRecordListState {
  return { records: reactState.slots[0]?.value as SalesRecordListState["records"], loadError: reactState.slots[1]?.value as string | null };
}

describe("useSalesRecordList", () => {
  beforeEach(() => {
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    {
      name: "successful response",
      respond: () => Promise.resolve(Response.json({ records: [{ date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 128500, visitorCount: null }] })),
      expected: { records: [{ date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 128500, visitorCount: null }], loadError: null },
    },
    { name: "non-OK response", respond: () => Promise.resolve(new Response(null, { status: 503 })), expected: { records: [], loadError: "登録に失敗しました（HTTP 503）" } },
    { name: "network error", respond: () => Promise.reject(new Error("network")), expected: { records: [], loadError: "登録済みの売上を読み込めませんでした" } },
  ])("returns the expected list state for a $name", async ({ respond, expected }) => {
    const fetchMock = vi.fn(respond);
    vi.stubGlobal("fetch", fetchMock);

    expect(useListUnderTest()).toEqual({ records: [], loadError: null });
    await flushMicrotasks();

    expect(currentList()).toEqual(expected);
    expect(fetchMock).toHaveBeenCalledWith("/00000000-0000-4000-8000-000000000000/api/sales-records?facilityId=facility%2Fa", { credentials: "same-origin" });
  });

  it("does not request sales records when no facility is selected", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect(useEmptyListUnderTest()).toEqual({ records: [], loadError: null });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
