import { describe, expect, it } from "vitest";
import { buildAdSiteAccessExamples } from "./ad-site-access-examples";
import type { ChannelRow } from "./ad-site-access-data";

const row = (overrides: Partial<ChannelRow> = {}): ChannelRow => ({
  channelId: "google", channelName: "経路A", cost: 1000, impressions: 200, clicks: 30, siteVisits: 20, advancePurchases: null, costPerPurchase: null, ...overrides,
});

describe("buildAdSiteAccessExamples", () => {
  it("offers only ranking questions backed by registered channel metrics", () => {
    expect(buildAdSiteAccessExamples([row()])).toEqual([
      "費用がいちばん大きいチャネルはどれですか",
      "クリックがいちばん多いチャネルはどれですか",
      "表示回数がいちばん多いチャネルはどれですか",
    ]);
  });

  it("omits unavailable values and returns no more than three questions", () => {
    expect(buildAdSiteAccessExamples([row({ cost: null, clicks: null, impressions: 1, siteVisits: 2 })])).toEqual([
      "表示回数がいちばん多いチャネルはどれですか",
      "サイト訪問がいちばん多いチャネルはどれですか",
    ]);
    expect(buildAdSiteAccessExamples([])).toEqual([]);
  });
});
