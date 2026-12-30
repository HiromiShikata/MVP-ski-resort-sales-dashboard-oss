import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  aggregateWeeklyRows,
  buildDailyRows,
  formatSnowDepth,
  listDatesEndingAt,
  parseWeatherResponse,
  summarizeSales,
  weatherSourceLabel,
  type SalesWeatherRow,
  type WeatherDay,
} from "./sales-weather-rows";


const salesWeatherRow = (date: string, overrides: Partial<SalesWeatherRow> = {}): SalesWeatherRow => ({
  key: date,
  label: date.slice(5),
  startDate: date,
  endDate: date,
  salesTenThousandYen: 100,
  weather: "晴",
  temperatureMaxCelsius: 5,
  temperatureMinCelsius: -1,
  snowDepthCentimeters: 10,
  ...overrides,
});

const weatherDay = (date: string, overrides: Partial<WeatherDay> = {}): WeatherDay => ({
  date,
  kind: "observed",
  weather: "晴",
  temperatureMaxCelsius: 5,
  temperatureMinCelsius: -1,
  snowDepthCentimeters: 10,
  ...overrides,
});

describe("weatherSourceLabel", () => {
  it.each([
    { status: "loading" as const, rows: [], station: "長野", expected: "天気を取得中" },
    { status: "failed" as const, rows: [], station: "長野", expected: "天気：取得できませんでした" },
    { status: "loaded" as const, rows: [salesWeatherRow("2026-11-28"), salesWeatherRow("2026-11-29")], station: "長野", expected: "天気：気象庁 長野（過去は観測値、今日は予報）" },
    { status: "loaded" as const, rows: [salesWeatherRow("2026-11-28"), salesWeatherRow("2026-11-29")], station: null, expected: "天気：気象庁（過去は観測値、今日は予報）" },
    { status: "loaded" as const, rows: [salesWeatherRow("2026-11-28", { weather: null })], station: "長野", expected: "天気：取得できませんでした" },
    { status: "loaded" as const, rows: [salesWeatherRow("2026-11-28"), salesWeatherRow("2026-11-29", { weather: null })], station: "長野", expected: "天気：気象庁 長野（一部の日は取得できませんでした）" },
    { status: "loaded" as const, rows: [salesWeatherRow("2026-11-28"), salesWeatherRow("2026-11-29", { weather: null })], station: null, expected: "天気：気象庁（一部の日は取得できませんでした）" },
    { status: "loaded" as const, rows: [salesWeatherRow("2026-11-28", { weather: null }), salesWeatherRow("2026-11-29", { weather: null })], station: "白馬", publishesWeather: false, expected: "天気：気象庁 白馬 は天気を発表していません（気温と積雪のみ）" },
    { status: "loaded" as const, rows: [salesWeatherRow("2026-11-28", { weather: null })], station: "白馬", publishesWeather: true, expected: "天気：取得できませんでした" },
    { status: "loaded" as const, rows: [salesWeatherRow("2026-11-28", { weather: null }), salesWeatherRow("2026-11-29")], station: "観測所A", publishesWeather: false, forecastAreaName: "予報区B", expected: "過去の日は気象庁の観測所Aの観測値（気温と積雪）、今日以降は予報区Bの予報です" },
    { status: "loaded" as const, rows: [salesWeatherRow("2026-11-28", { weather: null }), salesWeatherRow("2026-11-29")], station: null, publishesWeather: false, forecastAreaName: null, expected: "過去の日は気象庁の観測値（気温と積雪）、今日以降は予報区の予報です" }
  ])("returns the exact $status coverage label", ({ status, rows, station, publishesWeather, forecastAreaName, expected }) => {
    expect(weatherSourceLabel(rows, status, station, publishesWeather, forecastAreaName)).toBe(expected);
  });
});

describe("listDatesEndingAt", () => {
  it.each([
    { endDate: "2026-11-29", periodDays: 7, expectedFirst: "2026-11-23", expectedLength: 7 },
    { endDate: "2026-03-01", periodDays: 2, expectedFirst: "2026-02-28", expectedLength: 2 },
    { endDate: "2026-01-05", periodDays: 30, expectedFirst: "2025-12-07", expectedLength: 30 },
  ])("lists $expectedLength days ending at $endDate", ({ endDate, periodDays, expectedFirst, expectedLength }) => {
    const dates = listDatesEndingAt(endDate, periodDays);
    expect(dates).toHaveLength(expectedLength);
    expect(dates[0]).toBe(expectedFirst);
    expect(dates[dates.length - 1]).toBe(endDate);
  });
});

describe("buildDailyRows", () => {
  beforeEach(() => vi.clearAllMocks());
  it("uses registered sales by date and does not call the dummy generator", () => {
    const registeredSales = [
      { date: "2026-11-27", facilityId: "facility-a", category: "shop", salesYen: 128500 },
      { date: "2026-11-27", facilityId: "facility-a", category: "liftTicket", salesYen: 71500 },
      { date: "2026-11-29", facilityId: "facility-a", category: "restaurant", salesYen: 99000 },
    ];
    const input = { facilityId: "facility-a", periodDays: 3, endDate: "2026-11-29", weatherDays: null, registeredSales };
    const rows = buildDailyRows(input);
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.salesTenThousandYen)).toEqual([20, null, 9.9]);
  });

  it("keeps every weather field null when weatherDays is null", () => {
    const rows = buildDailyRows({ facilityId: "facility-a", periodDays: 7, endDate: "2026-11-29", weatherDays: null, registeredSales: [] });

    expect(rows).toHaveLength(7);
    expect(rows.every((row) => row.weather === null && row.temperatureMaxCelsius === null && row.temperatureMinCelsius === null && row.snowDepthCentimeters === null)).toBe(true);
    expect(rows.every((row) => row.salesTenThousandYen === null)).toBe(true);
  });

  it("returns null sales for every date when no sales are registered", () => {
    const input = { facilityId: "facility-a", periodDays: 7, endDate: "2026-11-29", weatherDays: null, registeredSales: [] };
    const rows = buildDailyRows(input);
    expect(rows.map((row) => row.salesTenThousandYen)).toEqual([null, null, null, null, null, null, null]);
  });

  it("uses the matching observed or forecast day and leaves an absent date null", () => {
    const rows = buildDailyRows({
      facilityId: "facility-a",
      periodDays: 3,
      endDate: "2026-11-29",
      weatherDays: [weatherDay("2026-11-27", { weather: "雪", temperatureMaxCelsius: 2, snowDepthCentimeters: 4 }), weatherDay("2026-11-29", { kind: "forecast", weather: "くもり", temperatureMinCelsius: null, snowDepthCentimeters: null })],
    });
    expect(rows.map(({ startDate, weather, temperatureMaxCelsius, temperatureMinCelsius, snowDepthCentimeters }) => ({ date: startDate, weather, temperatureMaxCelsius, temperatureMinCelsius, snowDepthCentimeters }))).toEqual([
      { date: "2026-11-27", weather: "雪", temperatureMaxCelsius: 2, temperatureMinCelsius: -1, snowDepthCentimeters: 4 },
      { date: "2026-11-28", weather: null, temperatureMaxCelsius: null, temperatureMinCelsius: null, snowDepthCentimeters: null },
      { date: "2026-11-29", weather: "くもり", temperatureMaxCelsius: 5, temperatureMinCelsius: null, snowDepthCentimeters: null },
    ]);
  });
});

describe("aggregateWeeklyRows", () => {
  it("aggregates seven-day groups with non-null extremes, tie order and last-day snow", () => {
    const rows = [
      salesWeatherRow("2026-11-23", { weather: "雪", temperatureMaxCelsius: 1, temperatureMinCelsius: -5, snowDepthCentimeters: 20 }),
      salesWeatherRow("2026-11-24", { weather: "晴", temperatureMaxCelsius: null, temperatureMinCelsius: -1, snowDepthCentimeters: 18 }),
      salesWeatherRow("2026-11-25", { weather: "晴", temperatureMaxCelsius: 8, temperatureMinCelsius: null, snowDepthCentimeters: 16 }),
      salesWeatherRow("2026-11-26", { weather: "雪", temperatureMaxCelsius: 4, temperatureMinCelsius: -8, snowDepthCentimeters: 14 }),
      salesWeatherRow("2026-11-27", { weather: null, temperatureMaxCelsius: 6, temperatureMinCelsius: -2, snowDepthCentimeters: 12 }),
      salesWeatherRow("2026-11-28", { weather: "晴", temperatureMaxCelsius: 3, temperatureMinCelsius: -4, snowDepthCentimeters: 10 }),
      salesWeatherRow("2026-11-29", { weather: null, temperatureMaxCelsius: null, temperatureMinCelsius: null, snowDepthCentimeters: 8 }),
      salesWeatherRow("2026-11-30", { weather: null, temperatureMaxCelsius: null, temperatureMinCelsius: null, snowDepthCentimeters: null }),
    ];
    expect(aggregateWeeklyRows(rows)).toEqual([
      expect.objectContaining({ key: "2026-11-23_2026-11-29", weather: "晴", temperatureMaxCelsius: 8, temperatureMinCelsius: -8, snowDepthCentimeters: 8, salesTenThousandYen: 700 }),
      expect.objectContaining({ key: "2026-11-30_2026-11-30", weather: null, temperatureMaxCelsius: null, temperatureMinCelsius: null, snowDepthCentimeters: null }),
    ]);
  });

  it.each([
    { name: "雪 appears first", weather: ["雪", "晴", "雪", "晴"], expected: "雪" },
    { name: "晴 appears first", weather: ["晴", "雪", "晴", "雪"], expected: "晴" },
  ])("keeps the earlier weather when non-null counts tie: $name", ({ weather, expected }) => {
    const rows = weather.map((value, index) => salesWeatherRow(`2026-12-${String(index + 1).padStart(2, "0")}`, { weather: value }));
    expect(aggregateWeeklyRows(rows)).toEqual([expect.objectContaining({ weather: expected })]);
  });
});

describe("parseWeatherResponse and formatSnowDepth", () => {
  it.each([
    { body: null, expected: null },
    { body: { today: "2026-11-29", days: [] }, expected: null },
    { body: { today: "2026-11-29", days: [{ date: "2026-11-29", kind: "observed", weather: 1, temperatureMaxCelsius: null, temperatureMinCelsius: null, snowDepthCentimeters: null }] }, expected: null },
  ])("rejects invalid body $body", ({ body, expected }) => expect(parseWeatherResponse(body)).toBe(expected));

  it("sorts a valid response and keeps nullable snow", () => {
    expect(parseWeatherResponse({ today: "2026-11-29", days: [weatherDay("2026-11-29", { kind: "forecast", snowDepthCentimeters: null }), weatherDay("2026-11-28", { snowDepthCentimeters: null })] })).toEqual({
      today: "2026-11-29",
      days: [weatherDay("2026-11-28", { snowDepthCentimeters: null }), weatherDay("2026-11-29", { kind: "forecast", snowDepthCentimeters: null })],
    });
    expect(formatSnowDepth(null)).toBe("—");
    expect(formatSnowDepth(12)).toBe("12cm");
  });
});

describe("summarizeSales", () => {
  it("summarizes an empty period as zero", () => {
    expect(summarizeSales([])).toEqual({ totalTenThousandYen: 0, dailyAverageTenThousandYen: 0, bestRow: null });
  });
});
