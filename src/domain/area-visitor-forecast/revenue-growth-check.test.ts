import { describe, expect, it } from "vitest";
import {
  growthPercentFromRatio,
  summarizeRevenueGrowthCheck,
} from "./revenue-growth-check";
import type { RevenueGrowthRatioRow } from "./area-visitor-forecast";

const fourYearRows: RevenueGrowthRatioRow[] = [
  { fiscalYear: "2023-07", predictedGrowthPreseasonRatio: 1.112503, predictedGrowthVisitorsRatio: 1.298401, predictedGrowthNaiveRatio: null, actualGrowthRatio: 1.3796991762476372 },
  { fiscalYear: "2024-07", predictedGrowthPreseasonRatio: 1.391485, predictedGrowthVisitorsRatio: 1.172367, predictedGrowthNaiveRatio: 1.3796991762476372, actualGrowthRatio: 1.23197130269782 },
  { fiscalYear: "2025-07", predictedGrowthPreseasonRatio: 1.03313, predictedGrowthVisitorsRatio: 1.171529, predictedGrowthNaiveRatio: 1.23197130269782, actualGrowthRatio: 1.2717601483935128 },
  { fiscalYear: "2026-07", predictedGrowthPreseasonRatio: 1.008483, predictedGrowthVisitorsRatio: 1.022908, predictedGrowthNaiveRatio: 1.2717601483935128, actualGrowthRatio: 1.0776710012735549 },
];

describe("growthPercentFromRatio", () => {
  it("converts a year-on-year ratio to a percentage rounded to one decimal", () => {
    const cases: { ratio: number; percent: number }[] = [
      { ratio: 1.3796991762476372, percent: 38 },
      { ratio: 1.112503, percent: 11.3 },
      { ratio: 0.9, percent: -10 },
    ];
    for (const { ratio, percent } of cases) {
      expect(growthPercentFromRatio(ratio)).toBe(percent);
    }
  });
});

describe("summarizeRevenueGrowthCheck", () => {
  it("compares the three methods over the same years in which all three exist", () => {
    const summary = summarizeRevenueGrowthCheck(fourYearRows);
    expect(summary.comparison).toEqual({
      fromFiscalYear: "2024-07",
      toFiscalYear: "2026-07",
      yearCount: 3,
      meanAbsoluteDifferencePoint: { preseason: 15.6, visitors: 7.2, sameAsLastYear: 12.7 },
    });
    expect(summary.rows[0]).toEqual({
      fiscalYear: "2023-07",
      preseasonGrowthPercent: 11.3,
      visitorsGrowthPercent: 29.8,
      sameAsLastYearGrowthPercent: null,
      actualGrowthPercent: 38,
    });
  });

  it("returns no comparison when no year has the same-growth value", () => {
    const summary = summarizeRevenueGrowthCheck([fourYearRows[0]]);
    expect(summary.comparison).toBeNull();
    expect(summary.rows).toHaveLength(1);
  });
});
