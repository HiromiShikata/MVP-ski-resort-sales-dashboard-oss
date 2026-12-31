import { describe, expect, it } from "vitest";
import type { HakubaObservationMonth } from "../../../domain/weather/hakuba-observation-monthly";
import type { JmaMonthlyValue } from "../../../domain/weather/jma-monthly-value";
import type { TourismVisitorRecord } from "../../../domain/tourism/hakuba-area-tourism-visitors";
import {
  combineMonthlyValues,
  formatWithSymbol,
  jmaSymbolMeaning,
  maxOf,
  meanOf,
  sumOf,
  summarizeSeasons,
  tourismYearRows,
} from "./hakuba-snow-tourism";

const cell = (value: number | null, symbol: JmaMonthlyValue["symbol"] = null): JmaMonthlyValue => ({ value, symbol });

function month(season: string, calendarYear: number, monthNumber: number, values: [JmaMonthlyValue, JmaMonthlyValue, JmaMonthlyValue]): HakubaObservationMonth {
  return {
    season,
    calendarYear,
    month: monthNumber,
    meanTemperatureCelsius: values[0],
    totalSnowfallCentimeters: values[1],
    maxSnowDepthCentimeters: values[2],
    sourceUrl: "https://example.invalid/monthly",
  };
}

describe("combineMonthlyValues", () => {
  it.each([
    {
      name: "sums complete months without a symbol",
      cells: [cell(10), cell(20), cell(30)],
      combine: sumOf,
      expected: { value: 60, symbol: null },
    },
    {
      name: "keeps the stronger of two symbols",
      cells: [cell(10, ")"), cell(20, "]"), cell(30)],
      combine: sumOf,
      expected: { value: 60, symbol: "]" },
    },
    {
      name: "returns no value when any month is empty, never interpolating",
      cells: [cell(10), cell(null), cell(30)],
      combine: sumOf,
      expected: { value: null, symbol: null },
    },
    {
      name: "carries the not-observed mark when a month is not observed",
      cells: [cell(10), cell(null, "///"), cell(30)],
      combine: maxOf,
      expected: { value: null, symbol: "///" },
    },
    {
      name: "averages temperatures",
      cells: [cell(-2), cell(0), cell(2), cell(4)],
      combine: meanOf,
      expected: { value: 1, symbol: null },
    },
  ])("$name", ({ cells, combine, expected }) => {
    expect(combineMonthlyValues(cells, combine)).toEqual(expected);
  });
});

describe("summarizeSeasons", () => {
  it("summarises December to March per season and keeps the JMA marks of the months", () => {
    const months = [
      month("2017-18", 2017, 12, [cell(-1.5), cell(91, "]"), cell(41, "]")]),
      month("2017-18", 2018, 1, [cell(-3), cell(100), cell(50)]),
      month("2017-18", 2018, 2, [cell(-2), cell(80), cell(60)]),
      month("2017-18", 2018, 3, [cell(3), cell(10), cell(45)]),
    ];
    expect(summarizeSeasons(months)).toEqual([
      {
        season: "2017-18",
        meanTemperatureCelsius: { value: -0.875, symbol: null },
        totalSnowfallCentimeters: { value: 281, symbol: "]" },
        maxSnowDepthCentimeters: { value: 60, symbol: "]" },
      },
    ]);
  });
});

describe("tourismYearRows", () => {
  const record = (municipality: TourismVisitorRecord["municipality"], calendarYear: number, totalHundredPersons: number | null): TourismVisitorRecord => ({
    municipality,
    calendarYear,
    totalHundredPersons,
    monthlyHundredPersons: [null, null, null, null, null, null, null, null, null, null, null, null],
    sourceDocument: null,
  });

  it("gives each year one total per municipality and keeps missing totals empty", () => {
    expect(
      tourismYearRows([
        record("白馬村", 2022, 100),
        record("小谷村", 2022, 50),
        record("大町市", 2022, 70),
        record("白馬村", 2021, 90),
        record("大町市", 2021, null),
      ]),
    ).toEqual([
      { calendarYear: 2021, totals: { "白馬村": 90, "小谷村": null, "大町市": null } },
      { calendarYear: 2022, totals: { "白馬村": 100, "小谷村": 50, "大町市": 70 } },
    ]);
  });
});

describe("formatWithSymbol", () => {
  it.each([
    { name: "plain value", cell: cell(1.25), digits: 1, expected: "1.3" },
    { name: "value with a quality mark", cell: cell(91, "]"), digits: 0, expected: "91 ]" },
    { name: "empty cell stays empty", cell: cell(null), digits: 0, expected: "" },
    { name: "not-observed mark is shown alone", cell: cell(null, "///"), digits: 0, expected: "///" },
  ])("formats $name", ({ cell: input, digits, expected }) => {
    expect(formatWithSymbol(input, digits)).toBe(expected);
  });
});

describe("jmaSymbolMeaning", () => {
  it.each([
    { symbol: null, expected: null },
    { symbol: ")" as const, expected: "準正常値（許容範囲で欠けているが、上位の統計では正常値と同等に扱う）" },
    { symbol: "]" as const, expected: "資料不足値（許容範囲を超えて欠けている。値は信用しにくく、通常は上位の統計に用いない）" },
    { symbol: "///" as const, expected: "欠測または観測を行っていない" },
  ])("explains symbol $symbol", ({ symbol, expected }) => {
    expect(jmaSymbolMeaning(symbol)).toBe(expected);
  });
});
