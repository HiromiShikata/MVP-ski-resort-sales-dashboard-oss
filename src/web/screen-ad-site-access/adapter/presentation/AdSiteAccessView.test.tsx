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

  it("shows the registered purchase count and cost per purchase in channel performance", () => {
    const html = renderToStaticMarkup(
      <AdSiteAccessView
        channelFilter="all"
        chartData={[]}
        lowestCostPerPurchase={2500}
        onChannelFilterChange={() => undefined}
        rows={[
          { channelId: "google", channelName: "Google 広告", cost: 10000, impressions: 1000, clicks: 100, siteVisits: 80, advancePurchases: 4, costPerPurchase: 2500 },
          { channelId: "line", channelName: "LINE", cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null, costPerPurchase: null },
        ]}
        salesLabel="前売り購入（全体）"
        sessionsLabel="サイト訪問（全体）"
        totalSpend={null}
        visibleChannels={adChannels}
      />,
    );

    expect(html).toContain("前売り購入</th>");
    expect(html).toContain("購入1件あたり費用</th>");
    expect(html).toContain(">4</td>");
    expect(html).toContain("¥2,500");
    expect(html).toContain("最も低い");
  });

  it("explains that the chart purchase series is the number of ticket inputs", () => {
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
      />,
    );

    expect(html).toContain("左軸：サイト訪問（セッション）／右軸：前売り購入（前売り券入力の枚数）");
  });
});
