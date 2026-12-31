import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Facility } from "../../../../domain/facility/facility";
import { useFacilities } from "./useFacilities";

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
  useEffect(effect: () => void) {
    effect();
  },
}));

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

function useFacilitiesUnderTest() {
  resetRenderCursor();
  return useFacilities();
}

describe("useFacilities", () => {
  beforeEach(() => {
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    {
      name: "registered facilities",
      response: { facilities: [{ id: "facility-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" }] },
      expected: [{ id: "facility-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" }],
    },
    { name: "no registered facilities", response: { facilities: [] }, expected: [] },
  ])("loads $name from GET /api/facilities", async ({ response, expected }) => {
    const fetchMock = vi.fn(() => Promise.resolve(Response.json(response)));
    vi.stubGlobal("fetch", fetchMock);

    expect(useFacilitiesUnderTest().facilities).toEqual([] as Facility[]);
    await flushMicrotasks();

    expect(reactState.slots[0]?.value).toEqual(expected);
    expect(fetchMock).toHaveBeenCalledWith("/00000000-0000-4000-8000-000000000000/api/facilities", { credentials: "same-origin" });
  });

  it("reports a failed facility request without inventing a facility", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("network"))));

    useFacilitiesUnderTest();
    await flushMicrotasks();

    expect(reactState.slots[0]?.value).toEqual([]);
    expect(reactState.slots[1]?.value).toBe("登録済みの施設を読み込めませんでした");
  });
});
