import { describe, expect, it } from "vitest";
import { buildAdSiteAccessInputExamples } from "./ad-site-access-input-examples";

describe("buildAdSiteAccessInputExamples", () => {
  it("uses the newest record's displayed date and values", () => {
    expect(buildAdSiteAccessInputExamples({ recordDate: "2026-12-30", adCostYen: 1234, siteSessionCount: 567 } as never)).toEqual([
      "いちばん新しい登録の日付はいつですか", "2026-12-30の広告費はいくらですか", "2026-12-30のサイトのアクセス数はいくつですか",
    ]);
  });

  it("keeps the all-three-or-none rule", () => {
    expect(buildAdSiteAccessInputExamples(undefined)).toEqual([]);
    expect(buildAdSiteAccessInputExamples({ recordDate: "", adCostYen: 1, siteSessionCount: 2 } as never)).toEqual([]);
  });
});
