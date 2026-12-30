import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { adChannels, type ChannelRow } from "../../domain/ad-site-access-data";
import { AdSiteAccessView } from "./AdSiteAccessView";

function noAdMetricsRow(channelId: ChannelRow["channelId"], channelName: string): ChannelRow {
  return {
    channelId,
    channelName,
    cost: null,
    impressions: null,
    clicks: null,
    siteVisits: 0,
    advancePurchases: 0,
    costPerPurchase: null,
  } as ChannelRow;
}

describe("AdSiteAccessView", () => {
  it("shows registration guidance in the empty state and keeps the screen heading", () => {
    const html = renderToStaticMarkup(
      <AdSiteAccessView
        channelFilter="all"
        chartData={[]}
        lowestCostPerPurchase={null}
        onChannelFilterChange={() => undefined}
        rows={[]}
        salesLabel="前売り購入（全体）"
        sessionsLabel="サイト訪問（全体）"
        totalSpend={null}
        visibleChannels={adChannels}
        registrationAction={{ label: "広告・サイトアクセスの入力", onClick: () => undefined }}
      />,
    );

    expect(html).toContain("広告・サイトアクセスと売上");
    expect(html).toContain("広告・サイトアクセスを入力すると、広告費・サイト訪問・前売り購入を表示できます。");
    expect(html).toContain("広告・サイトアクセスの入力");
  });

  it("renders dashes instead of numbers for missing ad cost, impressions, and clicks", () => {
    const rows = adChannels.map(({ id, name }) => noAdMetricsRow(id, name));
    const html = renderToStaticMarkup(
      <AdSiteAccessView
        channelFilter="all"
        chartData={[]}
        lowestCostPerPurchase={null}
        onChannelFilterChange={() => undefined}
        rows={rows}
        salesLabel="前売り購入（全体）"
        sessionsLabel="サイト訪問（全体）"
        totalSpend={0}
        visibleChannels={adChannels}
      />,
    );

    const tableRows = html.match(/<tr[^>]*>.*?<\/tr>/g)?.slice(1) ?? [];
    expect(tableRows).toHaveLength(adChannels.length);
    for (const row of tableRows) {
      const cells = row.match(/<td[^>]*>(.*?)<\/td>/g) ?? [];
      expect(cells.slice(1, 4).map((cell) => cell.replace(/<[^>]+>/g, ""))).toEqual(["—", "—", "—"]);
      expect(cells.slice(1, 4).map((cell) => cell.replace(/<[^>]+>/g, "").trim())).not.toContainEqual(expect.stringMatching(/\d/));
    }
  });

  it("does not render fiction labels", () => {
    const html = renderToStaticMarkup(
      <AdSiteAccessView
        channelFilter="all"
        chartData={[]}
        lowestCostPerPurchase={null}
        onChannelFilterChange={() => undefined}
        rows={[]}
        salesLabel="前売り購入（全体）"
        sessionsLabel="サイト訪問（全体）"
        totalSpend={0}
        visibleChannels={adChannels}
      />,
    );

    expect(html).not.toContain("（架空）");
    expect(html).not.toContain("架空のデータ（イメージ）");
  });
});
