import { describe, expect, it } from "vitest";
import { buildFacilityComparisonExamples } from "./facility-comparison-examples";

describe("buildFacilityComparisonExamples", () => {
  it("uses period totals and the highest-sales facility question", () => {
    expect(buildFacilityComparisonExamples({ periodDays: 7, summary: { salesManYen: 123, visitorCount: 456 }, rows: [{ facilityName: "施設A", salesManYen: 123, visitorCount: 10 }] } as never)).toEqual([
      "直近7日の売上の合計はいくらですか", "直近7日の来場者数の合計は何人ですか", "売上がいちばん多い施設はどれですか",
    ]);
  });

  it("omits unavailable values", () => {
    expect(buildFacilityComparisonExamples({ periodDays: 7, summary: { salesManYen: null, visitorCount: null }, rows: [] } as never)).toEqual([]);
  });
});
