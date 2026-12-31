import { describe, expect, it } from "vitest";
import { forecastSalesByDay, summarizeForecast, type DailySales } from "./forecast-sales-by-day";

function buildHistory(startDate: string, values: number[]): DailySales[] {
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  return values.map((salesYen, index) => ({
    date: new Date(startMs + index * 86_400_000).toISOString().slice(0, 10),
    salesYen,
  }));
}

const weeklyPattern = [200, 100, 100, 100, 100, 100, 300];
const fourWeeksFromSunday = buildHistory("2026-11-01", [...weeklyPattern, ...weeklyPattern, ...weeklyPattern, ...weeklyPattern]);
const alternating = buildHistory("2026-11-01", Array.from({ length: 28 }, (_, index) => (index < 14 ? 90 : 110)));

describe("forecastSalesByDay", () => {
  it.each([
    {
      name: "returns no days for empty history",
      history: [] as DailySales[],
      horizonDays: 7,
      expectedDates: [] as string[],
      expectedSales: [] as number[],
      expectedLower: [] as number[],
      expectedUpper: [] as number[],
    },
    {
      name: "constant history forecasts the mean with zero range",
      history: buildHistory("2026-11-01", Array.from({ length: 28 }, () => 1000)),
      horizonDays: 3,
      expectedDates: ["2026-11-29", "2026-11-30", "2026-12-01"],
      expectedSales: [1000, 1000, 1000],
      expectedLower: [1000, 1000, 1000],
      expectedUpper: [1000, 1000, 1000],
    },
    {
      name: "repeating weekly pattern is reproduced by weekday factors",
      history: fourWeeksFromSunday,
      horizonDays: 7,
      expectedDates: ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"],
      expectedSales: weeklyPattern,
      expectedLower: weeklyPattern,
      expectedUpper: weeklyPattern,
    },
    {
      name: "residual std of 10 gives a range of plus or minus 12.8",
      history: alternating,
      horizonDays: 2,
      expectedDates: ["2026-11-29", "2026-11-30"],
      expectedSales: [100, 100],
      expectedLower: [87.2, 87.2],
      expectedUpper: [112.8, 112.8],
    },
    {
      name: "only the trailing four weeks are used",
      history: [...buildHistory("2026-10-01", Array.from({ length: 31 }, () => 99999)), ...buildHistory("2026-11-01", Array.from({ length: 28 }, () => 500))].reverse(),
      horizonDays: 1,
      expectedDates: ["2026-11-29"],
      expectedSales: [500],
      expectedLower: [500],
      expectedUpper: [500],
    },
  ])("$name", ({ history, horizonDays, expectedDates, expectedSales, expectedLower, expectedUpper }) => {
    const { days } = forecastSalesByDay(history, horizonDays);
    expect(days.map((day) => day.date)).toEqual(expectedDates);
    days.forEach((day, index) => {
      expect(day.salesYen).toBeCloseTo(expectedSales[index], 6);
      expect(day.lowerYen).toBeCloseTo(expectedLower[index], 6);
      expect(day.upperYen).toBeCloseTo(expectedUpper[index], 6);
    });
  });

  it.each([
    { name: "lower bound is clamped at zero", history: buildHistory("2026-11-01", Array.from({ length: 28 }, (_, index) => (index % 2 === 0 ? 0 : 100))), expectedLowerMin: 0 },
  ])("$name", ({ history, expectedLowerMin }) => {
    const { days } = forecastSalesByDay(history, 7);
    days.forEach((day) => expect(day.lowerYen).toBeGreaterThanOrEqual(expectedLowerMin));
  });
});

describe("summarizeForecast", () => {
  it.each([
    { name: "zero std week", history: fourWeeksFromSunday, horizonDays: 7, expectedTotal: 1000, expectedLower: 1000, expectedUpper: 1000 },
    { name: "range scales with sqrt of days", history: alternating, horizonDays: 4, expectedTotal: 400, expectedLower: 400 - 1.28 * 10 * 2, expectedUpper: 400 + 1.28 * 10 * 2 },
  ])("$name", ({ history, horizonDays, expectedTotal, expectedLower, expectedUpper }) => {
    const summary = summarizeForecast(forecastSalesByDay(history, horizonDays));
    expect(summary.totalYen).toBeCloseTo(expectedTotal, 6);
    expect(summary.lowerYen).toBeCloseTo(expectedLower, 6);
    expect(summary.upperYen).toBeCloseTo(expectedUpper, 6);
  });
});
