import { describe, expect, it } from "vitest";
import { jmaForecastNaganoFixture } from "./fixtures/jma-forecast-nagano";
import { parseJmaForecast } from "./parse-jma-forecast";
import { findJmaForecastArea, jmaForecastUrl } from "./facility-weather-area";

describe("parseJmaForecast", () => {
  const currentForecastFixture = (weeklyMinimumForToday: string): unknown[] => [
    {
      reportDatetime: "2026-12-28T11:00:00+09:00",
      timeSeries: [
        {
          timeDefines: [
            "2026-12-28T09:00:00+09:00",
            "2026-12-28T00:00:00+09:00",
            "2026-12-29T00:00:00+09:00",
            "2026-12-29T09:00:00+09:00",
          ],
          areas: [{ weatherCodes: ["100", "100", "100", "100"] }],
        },
        {
          timeDefines: [
            "2026-12-28T09:00:00+09:00",
            "2026-12-28T00:00:00+09:00",
            "2026-12-29T00:00:00+09:00",
            "2026-12-29T09:00:00+09:00",
          ],
          areas: [{ area: { name: "長野", code: "48156" }, temps: ["6", "6", "-2", "5"] }],
        },
      ],
    },
    {
      timeSeries: [
        {
          timeDefines: ["2026-12-28T00:00:00+09:00", "2026-12-29T00:00:00+09:00", "2026-12-30T00:00:00+09:00"],
          areas: [{ weatherCodes: ["100", "100", "100"] }],
        },
        {
          timeDefines: ["2026-12-28T00:00:00+09:00", "2026-12-29T00:00:00+09:00", "2026-12-30T00:00:00+09:00"],
          areas: [{ tempsMin: [weeklyMinimumForToday, "", "-3"], tempsMax: ["6", "", "3"] }],
        },
      ],
    },
  ];

  it.each([
    { name: "short-term minimum", weeklyMinimumForToday: "", expectedTodayMinimum: null },
    { name: "weekly fallback", weeklyMinimumForToday: "1", expectedTodayMinimum: null },
  ])("keeps the minimum temperature null when the same-day slot is before the report time: $name", ({ weeklyMinimumForToday, expectedTodayMinimum }) => {
    expect(parseJmaForecast(currentForecastFixture(weeklyMinimumForToday))).toEqual([
      { date: "2026-12-28", weather: "晴", temperatureMaxCelsius: 6, temperatureMinCelsius: expectedTodayMinimum },
      { date: "2026-12-29", weather: "晴", temperatureMaxCelsius: 5, temperatureMinCelsius: -2 },
      { date: "2026-12-30", weather: "晴", temperatureMaxCelsius: 3, temperatureMinCelsius: -3 },
    ]);
  });

  it("merges short-term and weekly forecasts into one row per date", () => {
    expect(parseJmaForecast(jmaForecastNaganoFixture)).toEqual([
      { date: "2026-12-18", weather: "くもり 所により 雨か雪", temperatureMaxCelsius: null, temperatureMinCelsius: null },
      { date: "2026-12-19", weather: "くもり 所により 雨か雪", temperatureMaxCelsius: 8, temperatureMinCelsius: 2 },
      { date: "2026-12-20", weather: "くもり 時々 雪", temperatureMaxCelsius: 5, temperatureMinCelsius: 1 },
      { date: "2026-12-21", weather: "曇一時雪", temperatureMaxCelsius: 4, temperatureMinCelsius: -1 },
      { date: "2026-12-22", weather: "曇時々晴", temperatureMaxCelsius: 7, temperatureMinCelsius: -2 },
      { date: "2026-12-23", weather: "曇時々晴", temperatureMaxCelsius: 8, temperatureMinCelsius: -2 },
      { date: "2026-12-24", weather: "曇時々晴", temperatureMaxCelsius: 7, temperatureMinCelsius: -1 },
      { date: "2026-12-25", weather: "曇一時雨", temperatureMaxCelsius: 7, temperatureMinCelsius: 1 },
    ]);
  });

  it.each([
    { name: "null", input: null },
    { name: "empty array", input: [] },
    { name: "object", input: { timeSeries: [] } },
  ])("rejects $name", ({ input }) => {
    expect(() => parseJmaForecast(input)).toThrow("気象庁の予報データの形式が想定と異なります");
  });

  it("falls back to 不明 for unknown weather codes", () => {
    const input = [
      { timeSeries: [] },
      {
        timeSeries: [
          { timeDefines: ["2026-01-01T00:00:00+09:00"], areas: [{ weatherCodes: ["999"] }] },
          { timeDefines: ["2026-01-01T00:00:00+09:00"], areas: [{ tempsMax: ["3"], tempsMin: [""] }] },
        ],
      },
    ];
    expect(parseJmaForecast(input)).toEqual([
      { date: "2026-01-01", weather: "不明", temperatureMaxCelsius: 3, temperatureMinCelsius: null },
    ]);
  });

  it("keeps missing forecast fields as null", () => {
    expect(
      parseJmaForecast([
        {
          timeSeries: [
            { timeDefines: ["2026-01-01T00:00:00+09:00"], areas: [{}] },
          ],
        },
        {
          timeSeries: [
            { timeDefines: ["2026-01-01T00:00:00+09:00"], areas: [{}] },
          ],
        },
      ]),
    ).toEqual([]);
  });
});

describe("findJmaForecastArea", () => {
  it.each([{ code: "200000" }, { code: "150000" }, { code: "070000" }, { code: "016000" }])(
    "finds the forecast area for $code",
    ({ code }) => {
      const area = findJmaForecastArea(code);
      expect(area?.code).toBe(code);
      expect(area && jmaForecastUrl(area)).toBe(`https://www.jma.go.jp/bosai/forecast/data/forecast/${code}.json`);
    },
  );

  it("returns null for codes outside the JMA forecast areas", () => {
    expect(findJmaForecastArea("999999")).toBeNull();
  });
});
