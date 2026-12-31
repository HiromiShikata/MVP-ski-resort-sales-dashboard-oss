import { describe, expect, it } from "vitest";
import { buildAreaVisitorForecastExamples } from "./area-visitor-forecast-examples";

describe("buildAreaVisitorForecastExamples", () => {
  it("builds monthly maximum, total, and December examples", () => {
    expect(buildAreaVisitorForecastExamples({ season: "2026-27", createdAt: "2026-12-28T00:00:00Z", method: "visitors_only", months: [
      { month: 12, meanThousand: 165.2, lowThousand: 100, highThousand: 200, actualThousand: null },
      { month: 1, meanThousand: 379.2, lowThousand: 200, highThousand: 500, actualThousand: null },
      { month: 2, meanThousand: 360.1, lowThousand: 200, highThousand: 500, actualThousand: null },
      { month: "total", meanThousand: 1087.8, lowThousand: 800, highThousand: 1300, actualThousand: null },
    ] })).toEqual([
      "来場者がいちばん多いと予測しているのは何月ですか",
      "今シーズンの合計の予測は何人ですか",
      "12月の予測は何人ですか",
    ]);
  });

  it("returns only available examples and does not treat total as a month", () => {
    expect(buildAreaVisitorForecastExamples({ season: "2026-27", createdAt: "2026-12-28T00:00:00Z", method: "visitors_only", months: [{ month: "total", meanThousand: 1087.8, lowThousand: 800, highThousand: 1300, actualThousand: null }] })).toEqual(["今シーズンの合計の予測は何人ですか"]);
    expect(buildAreaVisitorForecastExamples({ season: "2026-27", createdAt: "2026-12-28T00:00:00Z", method: "visitors_only", months: [] })).toEqual([]);
  });

  it("reports one example for a single numbered month without a total", () => {
    expect(buildAreaVisitorForecastExamples({ season: "2026-27", createdAt: "2026-12-28T00:00:00Z", method: "visitors_only", months: [{ month: 12, meanThousand: 165.2, lowThousand: 100, highThousand: 200, actualThousand: null }] })).toEqual([
      "来場者がいちばん多いと予測しているのは何月ですか",
      "12月の予測は何人ですか",
    ]);
  });
});
