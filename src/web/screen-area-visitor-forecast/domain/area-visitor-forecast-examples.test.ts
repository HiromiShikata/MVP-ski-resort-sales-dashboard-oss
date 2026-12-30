import { describe, expect, it } from "vitest";
import { buildAreaVisitorForecastExamples } from "./area-visitor-forecast-examples";

describe("buildAreaVisitorForecastExamples", () => {
  it("builds monthly maximum, total, and monthly minimum examples", () => {
    expect(buildAreaVisitorForecastExamples({ season: "2026-27", createdAt: "2026-12-28T00:00:00Z", method: "visitors_only", months: [
      { month: 12, meanThousand: 165.2, lowThousand: 100, highThousand: 200, actualThousand: null },
      { month: 1, meanThousand: 379.2, lowThousand: 200, highThousand: 500, actualThousand: null },
      { month: 2, meanThousand: 360.1, lowThousand: 200, highThousand: 500, actualThousand: null },
      { month: "total", meanThousand: 1087.8, lowThousand: 800, highThousand: 1300, actualThousand: null },
    ] })).toEqual([
      "「予測 2026-27」の1月の「予測」の「379.2」について教えて",
      "「予測 2026-27」の合計の「予測」の「1,087.8」について教えて",
      "「予測 2026-27」の12月の「予測」の「165.2」について教えて",
    ]);
  });

  it("returns only available examples and does not treat total as a month", () => {
    expect(buildAreaVisitorForecastExamples({ season: "2026-27", createdAt: "2026-12-28T00:00:00Z", method: "visitors_only", months: [{ month: "total", meanThousand: 1087.8, lowThousand: 800, highThousand: 1300, actualThousand: null }] })).toEqual(["「予測 2026-27」の合計の「予測」の「1,087.8」について教えて"]);
    expect(buildAreaVisitorForecastExamples({ season: "2026-27", createdAt: "2026-12-28T00:00:00Z", method: "visitors_only", months: [] })).toEqual([]);
  });

  it("reports one example for a single numbered month without a total", () => {
    expect(buildAreaVisitorForecastExamples({ season: "2026-27", createdAt: "2026-12-28T00:00:00Z", method: "visitors_only", months: [{ month: 12, meanThousand: 165.2, lowThousand: 100, highThousand: 200, actualThousand: null }] })).toEqual([
      "「予測 2026-27」の12月の「予測」の「165.2」について教えて",
    ]);
  });
});
