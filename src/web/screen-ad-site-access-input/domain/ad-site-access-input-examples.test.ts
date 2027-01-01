import { describe, expect, it } from "vitest";
import { buildAdSiteAccessInputExamples } from "./ad-site-access-input-examples";

describe("buildAdSiteAccessInputExamples", () => {
  it("names the newest record's date and channel with the screen's channel name", () => {
    expect(buildAdSiteAccessInputExamples({ recordDate: "2026-12-30", channel: "yahoo", adCostYen: 1234, siteSessionCount: 567 } as never)).toEqual([
      "いちばん新しい登録の日付はいつですか", "2026-12-30のYahoo!広告の広告費はいくらですか", "2026-12-30のYahoo!広告のサイトのアクセス数はいくつですか",
    ]);
  });

  it("omits the cost question when the record has no cost", () => {
    expect(buildAdSiteAccessInputExamples({ recordDate: "2026-12-30", channel: "organic", adCostYen: null, siteSessionCount: 567 } as never)).toEqual([
      "いちばん新しい登録の日付はいつですか", "2026-12-30の広告以外のサイトのアクセス数はいくつですか",
    ]);
  });

  it("keeps only the date question when the channel has no screen name", () => {
    expect(buildAdSiteAccessInputExamples({ recordDate: "2026-12-30", channel: "unknown", adCostYen: 1, siteSessionCount: 2 } as never)).toEqual([
      "いちばん新しい登録の日付はいつですか",
    ]);
  });

  it("offers nothing without a record or a valid date", () => {
    expect(buildAdSiteAccessInputExamples(undefined)).toEqual([]);
    expect(buildAdSiteAccessInputExamples({ recordDate: "", channel: "google", adCostYen: 1, siteSessionCount: 2 } as never)).toEqual([]);
    expect(buildAdSiteAccessInputExamples({ recordDate: "—", channel: "google", adCostYen: 1, siteSessionCount: 2 } as never)).toEqual([]);
  });
});
