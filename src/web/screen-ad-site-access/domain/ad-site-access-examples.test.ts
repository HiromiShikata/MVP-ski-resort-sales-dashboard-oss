import { describe, expect, it } from "vitest";
import { buildAdSiteAccessExamples } from "./ad-site-access-examples";
import type { ChannelRow } from "./ad-site-access-data";

const row = (overrides: Partial<ChannelRow> = {}): ChannelRow => ({
  channelId: "organic", channelName: "経路A", cost: 1000, impressions: 200, clicks: 30, siteVisits: 20, advancePurchases: 10, costPerPurchase: null, ...overrides,
});

describe("buildAdSiteAccessExamples", () => {
  it("offers the named ranking questions in contract order and fills free slots", () => {
    expect(buildAdSiteAccessExamples([row()])).toEqual([
      "広告費がいちばん大きい経路はどれですか",
      "クリックがいちばん多い経路はどれですか",
      "前売り購入がいちばん多い経路はどれですか",
    ]);
  });

  it("omits unavailable values and returns no more than three questions", () => {
    expect(buildAdSiteAccessExamples([row({ cost: null, clicks: null, advancePurchases: null, impressions: 1, siteVisits: 2 })])).toEqual([
      "表示回数がいちばん多い経路はどれですか",
      "サイト訪問がいちばん多い経路はどれですか",
    ]);
    expect(buildAdSiteAccessExamples([])).toEqual([]);
  });
});
