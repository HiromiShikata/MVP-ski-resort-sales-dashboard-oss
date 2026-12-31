import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SalesForecastState } from "./useSalesForecast";
import { useSalesForecast } from "./useSalesForecast";

const reactState = vi.hoisted(() => ({
  effectDependencies: undefined as unknown[] | undefined,
  slots: [] as { value: unknown }[],
  cursor: 0,
}));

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
  useEffect(effect: () => void, dependencies: unknown[]) {
    if (reactState.effectDependencies?.every((dependency, index) => Object.is(dependency, dependencies[index]))) return;
    reactState.effectDependencies = dependencies;
    effect();
  },
  useMemo<T>(factory: () => T) {
    return factory();
  },
}));

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

function useForecastUnderTest(periodDays = 7): SalesForecastState {
  resetRenderCursor();
  return useSalesForecast("facility/a", periodDays);
}

const forecastResponseWithPredictions = {
  days: Array.from({ length: 7 }, (_, index) => ({
    date: `2026-12-${String(index + 23).padStart(2, "0")}`,
    expectedYen: 100000,
    lowYen: 90000,
    highYen: 110000,
  })),
  factors: [],
};

describe("useSalesForecast", () => {
  beforeEach(() => {
    reactState.effectDependencies = undefined;
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    {
      name: "successful response",
      respond: (input: RequestInfo | URL) => String(input).includes("forecast")
        ? Promise.resolve(Response.json({ areaName: "長野県", ...forecastResponseWithPredictions }))
        : Promise.resolve(Response.json({ records: [
          { date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 128500 },
          { date: "2026-12-18", facilityId: "facility/a", category: "liftTicket", salesYen: 71500 },
          { date: "2026-12-19", facilityId: "facility/a", category: "restaurant", salesYen: 99000 },
        ] })),
      expectedSource: "api",
      expectedWeatherDetail: "気象庁 長野県の予報（効果は未算出）",
    },
    {
      name: "successful response without a forecast area name",
      respond: (input: RequestInfo | URL) => String(input).includes("forecast")
        ? Promise.resolve(Response.json(forecastResponseWithPredictions))
        : Promise.resolve(Response.json({ records: [
          { date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 128500 },
          { date: "2026-12-18", facilityId: "facility/a", category: "liftTicket", salesYen: 71500 },
          { date: "2026-12-19", facilityId: "facility/a", category: "restaurant", salesYen: 99000 },
        ] })),
      expectedSource: "api",
      expectedWeatherDetail: "気象庁の予報（効果は未算出）",
    },
  ])("returns forecast state for a $name", async ({ respond, expectedSource, expectedWeatherDetail }) => {
    const fetchMock = vi.fn(respond);
    vi.stubGlobal("fetch", fetchMock);

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    const forecast = useForecastUnderTest();
    expect(forecast).not.toBeNull();
    expect(forecast?.status).toBeUndefined();
    expect(forecast?.history.source).toBe(expectedSource);
    expect(forecast?.history.days).toEqual([
      { date: "2026-12-18", salesYen: 200000 },
      { date: "2026-12-19", salesYen: 99000 },
    ]);
    expect(forecast?.factors.find((factor) => factor.name === "天気予報")).toEqual({ name: "天気予報", detail: expectedWeatherDetail, effectPercent: null });
    expect(forecast?.factors.find((factor) => factor.name === "積雪")).toEqual({ name: "積雪", detail: "ゲレンデの積雪量（効果は未算出）", effectPercent: null });
    expect(forecast?.factors.find((factor) => factor.name === "曜日")?.effectPercent).not.toBeNull();
    expect(fetchMock).toHaveBeenCalledWith("/00000000-0000-4000-8000-000000000000/api/sales-records?facilityId=facility%2Fa", { credentials: "same-origin" });
  });

  it("uses the forecast area name in the fallback weather factor", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
      ? Promise.resolve(Response.json({ areaName: "長野県", days: [], factors: [] }))
      : Promise.resolve(Response.json({ records: [{ date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 128500 }] })));
    vi.stubGlobal("fetch", fetchMock);

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    const forecast = useForecastUnderTest();
    expect(forecast?.factors.find((factor) => factor.name === "天気予報")).toEqual({ name: "天気予報", detail: "気象庁 長野県の予報（効果は未算出）", effectPercent: null });
  });

  it("returns empty after a successful response with zero sales records", async () => {
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
      ? Promise.resolve(Response.json(forecastResponseWithPredictions))
      : Promise.resolve(Response.json({ records: [] }))));

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    const state = useForecastUnderTest();
    expect(state).toMatchObject({ status: "empty" });
    expect(state).not.toMatchObject({ status: "loading" });
    expect(state).not.toMatchObject({ status: "loaded" });
  });

  it.each([
    { name: "API failure", respond: () => Promise.resolve(new Response(null, { status: 401 })) },
    { name: "network failure", respond: () => Promise.reject(new Error("network")) },
  ])("returns failed after a $name", async ({ respond }) => {
    vi.stubGlobal("fetch", vi.fn(respond));

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    const state = useForecastUnderTest();
    expect(state).toMatchObject({ status: "failed" });
    expect(state).not.toMatchObject({ status: "loading" });
    expect(state).not.toMatchObject({ status: "loaded" });
  });

  it("returns failed for a 401 response", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(null, { status: 401 }))));

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    expect(useForecastUnderTest()).toMatchObject({ status: "failed" });
  });

  it("does not show a generated holiday factor", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
        ? Promise.resolve(Response.json(forecastResponseWithPredictions))
        : Promise.resolve(Response.json({ records: [{ date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 128500 }] }))),
    );

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    const forecast = useForecastUnderTest();
    expect(forecast).not.toBeNull();
    expect(forecast?.status).toBeUndefined();
    expect(forecast?.factors.find((factor) => factor.name === "祝日・連休")?.effectPercent).toBeNull();
  });

  it("includes advance-ticket sales as a factor", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
        ? Promise.resolve(Response.json(forecastResponseWithPredictions))
        : Promise.resolve(Response.json({ records: [{ date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 128500 }] }))),
    );

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    const forecast = useForecastUnderTest();
    expect(forecast?.factors.some((factor) => factor.name === "前売り券販売")).toBe(true);
  });

  it("uses /api/forecast for plotted values and all returned factor effects", async () => {
    const forecastResponse = {
      forecastDate: "2026-12-22",
      days: [
        { date: "2026-12-23", expectedYen: 321000, lowYen: 300000, highYen: 340000, weatherShiftYen: 1000 },
        { date: "2026-12-24", expectedYen: 654000, lowYen: 600000, highYen: 700000, weatherShiftYen: null },
      ],
      factors: [
        { name: "前売り券販売", detail: "前売り券", effectPercent: 12 },
        { name: "天気予報", detail: "天気", effectPercent: -8 },
        { name: "積雪", detail: "積雪", effectPercent: 25 },
      ],
    };
    const fetchMock = vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
      ? Promise.resolve(Response.json(forecastResponse))
      : Promise.resolve(Response.json({ records: [
        { date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 128500 },
        { date: "2026-12-19", facilityId: "facility/a", category: "restaurant", salesYen: 99000 },
      ] })));
    vi.stubGlobal("fetch", fetchMock);

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    const state = useForecastUnderTest();
    expect(fetchMock).toHaveBeenCalledWith("/00000000-0000-4000-8000-000000000000/api/forecast?facilityId=facility%2Fa", { credentials: "same-origin" });
    expect(state?.forecast.days.map((day) => day.expectedYen)).toEqual([321000, 654000]);
    expect(state?.factors.filter((factor) => ["前売り券販売", "天気予報", "積雪"].includes(factor.name))).toEqual(forecastResponse.factors);
    expect(state?.factors.filter((factor) => ["前売り券販売", "天気予報", "積雪"].includes(factor.name)).some((factor) => factor.detail.includes("効果は未算出"))).toBe(false);
  });

  it("keeps only server-predicted days and spans the server target period", async () => {
    const forecastResponse = {
      forecastDate: "2026-12-22",
      days: [
        { date: "2026-12-23", expectedYen: 321000, lowYen: 300000, highYen: 340000, weatherShiftYen: null },
        { date: "2026-12-24", expectedYen: null, lowYen: null, highYen: null, weatherShiftYen: null },
        { date: "2026-12-25", expectedYen: null, lowYen: null, highYen: null, weatherShiftYen: null },
        { date: "2026-12-26", expectedYen: null, lowYen: null, highYen: null, weatherShiftYen: null },
        { date: "2026-12-27", expectedYen: null, lowYen: null, highYen: null, weatherShiftYen: null },
        { date: "2026-12-28", expectedYen: null, lowYen: null, highYen: null, weatherShiftYen: null },
        { date: "2026-12-29", expectedYen: null, lowYen: null, highYen: null, weatherShiftYen: null },
      ],
      factors: [],
    };
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
      ? Promise.resolve(Response.json(forecastResponse))
      : Promise.resolve(Response.json({ records: [{ date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 120000 }] }))));

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();
    const state = useForecastUnderTest();

    expect(state?.forecast.days.map((day) => day.date)).toEqual(["2026-12-23"]);
    expect(state?.summary).toEqual({ totalYen: 321000, lowerYen: 300000, upperYen: 340000 });
    expect(state?.rangeLabel).toBe("12/23〜12/29");
    expect(state?.chartData).toHaveLength(8);
    expect(state?.chartData[0]).toEqual({ label: "12/18", actual: 12, forecast: 12, range: [12, 12] });
    expect(state?.chartData.slice(-7)).toEqual([
      { label: "12/23", actual: null, forecast: 32, range: [30, 34] },
      { label: "12/24", actual: null, forecast: null, range: null },
      { label: "12/25", actual: null, forecast: null, range: null },
      { label: "12/26", actual: null, forecast: null, range: null },
      { label: "12/27", actual: null, forecast: null, range: null },
      { label: "12/28", actual: null, forecast: null, range: null },
      { label: "12/29", actual: null, forecast: null, range: null },
    ]);
  });

  it.each([
    { reason: "insufficient_history", expected: { kind: "insufficient_history", message: "登録が足りないため、説明はありません" } },
    { reason: "ai_unavailable", expected: { kind: "error", message: "AIから説明を取得できませんでした" } },
  ])("maps $reason explanation without fabricating a body", async ({ reason, expected }) => {
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
      ? Promise.resolve(Response.json({ days: [{ date: "2026-12-23", expectedYen: null, lowYen: null, highYen: null }], factors: [], explanation: { modelId: "model", body: null, unavailableReason: reason } }))
      : Promise.resolve(Response.json({ records: [{ date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 120000 }] }))));

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    expect(useForecastUnderTest()?.explanation).toEqual(expected);
  });

  it("does not locally forecast or report weekday effect when every server day is null", async () => {
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
      ? Promise.resolve(Response.json({
        days: Array.from({ length: 7 }, (_, index) => ({ date: `2026-12-${String(index + 23).padStart(2, "0")}`, expectedYen: null, lowYen: null, highYen: null })),
        factors: [],
        explanation: { modelId: "model", body: null, unavailableReason: "insufficient_history" },
      }))
      : Promise.resolve(Response.json({ records: [{ date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 120000 }] }))));

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();
    const state = useForecastUnderTest();

    expect(state?.forecast.days).toEqual([]);
    expect(state?.summary).toBeNull();
    expect(state?.chartData).toEqual([
      { label: "12/18", actual: 12, forecast: null, range: null },
      { label: "12/23", actual: null, forecast: null, range: null },
      { label: "12/24", actual: null, forecast: null, range: null },
      { label: "12/25", actual: null, forecast: null, range: null },
      { label: "12/26", actual: null, forecast: null, range: null },
      { label: "12/27", actual: null, forecast: null, range: null },
      { label: "12/28", actual: null, forecast: null, range: null },
      { label: "12/29", actual: null, forecast: null, range: null },
    ]);
    expect(state?.crowdedDays).toEqual([]);
    expect(state?.factors.find((factor) => factor.name === "曜日")?.effectPercent).toBeNull();
  });

  it("fails instead of falling back locally when the forecast response arrays are malformed", async () => {
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
      ? Promise.resolve(Response.json({ days: {}, factors: [] }))
      : Promise.resolve(Response.json({ records: [{ date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 120000 }] }))));

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    expect(useForecastUnderTest()).toMatchObject({ status: "failed" });
  });

  it("returns failed when /api/forecast fails even if sales history succeeds", async () => {
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
      ? Promise.resolve(new Response(null, { status: 503 }))
      : Promise.resolve(Response.json({ records: [{ date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 128500 }] }))));

    expect(useForecastUnderTest()).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    expect(useForecastUnderTest()).toMatchObject({ status: "failed" });
  });

  it("updates chart data length when periodDays changes without refetching history", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => String(input).includes("forecast")
      ? Promise.resolve(Response.json(forecastResponseWithPredictions))
      : Promise.resolve(Response.json({ records: [
        { date: "2026-12-13", facilityId: "facility/a", category: "shop", salesYen: 10000 },
        { date: "2026-12-14", facilityId: "facility/a", category: "shop", salesYen: 20000 },
        { date: "2026-12-15", facilityId: "facility/a", category: "shop", salesYen: 30000 },
        { date: "2026-12-16", facilityId: "facility/a", category: "shop", salesYen: 40000 },
        { date: "2026-12-17", facilityId: "facility/a", category: "shop", salesYen: 50000 },
        { date: "2026-12-18", facilityId: "facility/a", category: "shop", salesYen: 60000 },
      ] })));
    vi.stubGlobal("fetch", fetchMock);

    expect(useForecastUnderTest(2)).toMatchObject({ status: "loading" });
    await flushMicrotasks();

    const shortPeriod = useForecastUnderTest(2);
    expect(shortPeriod.chartData).toHaveLength(9);

    const longPeriod = useForecastUnderTest(5);
    expect(longPeriod.chartData).toHaveLength(12);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
