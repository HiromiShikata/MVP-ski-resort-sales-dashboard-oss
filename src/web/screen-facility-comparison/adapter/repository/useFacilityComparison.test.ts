import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FacilityComparison } from "../../domain/facility-comparison";
import { useFacilityComparison } from "./useFacilityComparison";

const reactState = vi.hoisted(() => ({ slots: [] as { value: unknown }[], cursor: 0 }));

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
  useCallback<T extends (...arguments_: never[]) => unknown>(callback: T) {
    return callback;
  },
  useEffect(effect: () => void) {
    effect();
  },
  useMemo<T>(factory: () => T) {
    return factory();
  },
}));

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

function useComparisonUnderTest(): FacilityComparison | null {
  reactState.cursor = 0;
  return useFacilityComparison("facility-a", 30);
}

describe("useFacilityComparison", () => {
  beforeEach(() => {
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches registered sales and exposes their sales and visitor totals", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(
        Response.json({
          records: [
            { date: "2026-12-18", facilityId: "facility-a", category: "lift_ticket", salesYen: 120000, visitorCount: 100 },
            { date: "2026-12-19", facilityId: "facility-a", category: "shop", salesYen: 80000, visitorCount: 50 },
          ],
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    expect(useComparisonUnderTest()).toBeNull();
    await flushMicrotasks();

    const comparison = useComparisonUnderTest();
    expect(comparison).not.toBeNull();
    const selectedRow = comparison?.rows.find((row) => row.facilityId === "facility-a");
    expect(selectedRow?.salesManYen).toBe(20);
    expect(selectedRow?.visitorCount).toBe(150);
    expect(fetchMock).toHaveBeenCalledWith("/00000000-0000-4000-8000-000000000000/api/sales-records?facilityId=facility-a", { credentials: "same-origin" });
  });
});
