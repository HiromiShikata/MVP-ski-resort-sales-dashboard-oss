import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WeatherState } from "./useDailySalesWeather";
import { useDailySalesWeather } from "./useDailySalesWeather";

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

function useWeatherUnderTest(): WeatherState {
  resetRenderCursor();
  return useDailySalesWeather("facility/a", 30);
}

function currentWeather(): WeatherState {
  return reactState.slots[0]?.value as WeatherState;
}

describe("useDailySalesWeather", () => {
  beforeEach(() => {
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests the facility and period and returns a loaded response", async () => {
    const response = { today: "2026-12-22", areaName: "長野県", observationStationName: "長野", days: [{ date: "2026-12-22", kind: "forecast", weather: "晴", temperatureMaxCelsius: 4, temperatureMinCelsius: null, snowDepthCentimeters: null }] };
    const fetchMock = vi.fn(() => Promise.resolve(Response.json(response)));
    vi.stubGlobal("fetch", fetchMock);

    expect(useWeatherUnderTest()).toBeNull();
    await flushMicrotasks();

    expect(currentWeather()).toEqual({ facilityId: "facility/a", periodDays: 30, status: "loaded", response });
    expect(fetchMock).toHaveBeenCalledWith("/00000000-0000-4000-8000-000000000000/api/weather?facilityId=facility%2Fa&periodDays=30", expect.anything());
  });

  it.each([
    { name: "non-OK response", respond: () => Promise.resolve(new Response(null, { status: 503 })) },
    { name: "invalid response body", respond: () => Promise.resolve(Response.json({ today: "2026-12-22", days: [{ date: "bad" }] })) },
    { name: "network error", respond: () => Promise.reject(new Error("network")) },
  ])("returns failed for a $name", async ({ respond }) => {
    vi.stubGlobal("fetch", vi.fn(respond));
    expect(useWeatherUnderTest()).toBeNull();
    await flushMicrotasks();
    expect(currentWeather()).toEqual({ facilityId: "facility/a", periodDays: 30, status: "failed" });
  });
});
