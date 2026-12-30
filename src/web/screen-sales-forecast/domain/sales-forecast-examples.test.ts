import { describe, expect, it } from "vitest";
import { buildSalesForecastExamples } from "./sales-forecast-examples";

describe("buildSalesForecastExamples", () => {
  it("asks about the summary values without exposing implementation labels", () => {
    expect(buildSalesForecastExamples({ summary: { totalYen: 1_000_000, lowerYen: 800_000, upperYen: 1_200_000 }, rangeLabel: "12/30〜1/5", factors: [] } as never)).toEqual([
      "来週の予測売上はいくらですか", "来週の予測の範囲はいくらからいくらですか", "来週の予測はいつからいつまでですか",
    ]);
  });

  it("publishes no questions without a summary", () => {
    expect(buildSalesForecastExamples({ summary: null, rangeLabel: "12/30〜1/5", factors: [] } as never)).toEqual([]);
  });
});
