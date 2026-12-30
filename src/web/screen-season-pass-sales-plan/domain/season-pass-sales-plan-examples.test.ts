import { describe, expect, it } from "vitest";
import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
import type { MonthlyVisitorAverage } from "../../../../domain/area-visitor-forecast/monthly-visitor-average";
import { buildSeasonPassSalesPlanExamples } from "./season-pass-sales-plan-examples";

type Product = MarketTicketPrice["products"]["season_pass"];

const product: Product = {
  listCount: 3,
  datedListCount: 3,
  undatedListCount: 0,
  sellerCount: 2,
  months: [
    { month: "2026-03", listCount: 1, listWithDiscountCount: 1, discountMedianPercent: 12.5, discountMinPercent: 4, discountMaxPercent: 20, listWithPerksCount: 1 },
    { month: "2026-04", listCount: 1, listWithDiscountCount: 1, discountMedianPercent: 20, discountMinPercent: 5, discountMaxPercent: 30, listWithPerksCount: 1 },
    { month: "2026-05", listCount: 1, listWithDiscountCount: 1, discountMedianPercent: null, discountMinPercent: null, discountMaxPercent: null, listWithPerksCount: 1 },
  ],
  firstSaleMonth: [], priceLevelCount: [], withLimitCount: 0, withPerksCount: 2,
};

const visitorAverages: readonly MonthlyVisitorAverage[] = [
  { month: 2, averageThousand: 123.4 }, { month: 1, averageThousand: 100 },
];

describe("buildSeasonPassSalesPlanExamples", () => {
  it("builds examples from the selected product and sorted visitor averages", () => {
    expect(buildSeasonPassSalesPlanExamples({ product, visitorAverages })).toEqual([
      "「月別の料金表」の2026-04の「中央値」の「20」について教えて",
      "「白馬エリアの来場者数」の2月の「平均（千人）」の「123.4」について教えて",
      "「月ごとの割引率の中央値」の「12.5%〜20%」について教えて",
    ]);
  });

  it("omits examples whose source data is missing", () => {
    expect(buildSeasonPassSalesPlanExamples({ product: null, visitorAverages })).toEqual([]);
    expect(buildSeasonPassSalesPlanExamples({ product: { ...product, months: [] }, visitorAverages: [] })).toEqual([]);
    expect(buildSeasonPassSalesPlanExamples({ product: { ...product, months: product.months.map((month) => ({ ...month, discountMedianPercent: null })) }, visitorAverages: [] })).toEqual([]);
  });
});
