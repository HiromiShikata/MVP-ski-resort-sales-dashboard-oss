import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { MarketSummary } from "./MarketSummary";

const month = (value: string, median: number | null) => ({
  month: value, listCount: 1, listWithDiscountCount: 1, discountMedianPercent: median,
  discountMinPercent: median, discountMaxPercent: median, listWithPerksCount: 0,
});

describe("MarketSummary", () => {
  afterEach(cleanup);
  it("computes the counts and the median range from the product months", () => {
    render(<MarketSummary
      product={{
        listCount: 12, datedListCount: 9, undatedListCount: 3, sellerCount: 4,
        months: [month("2026-03", 10), month("2026-04", 25), month("2026-05", null)],
        firstSaleMonth: [], priceLevelCount: [], withLimitCount: 0, withPerksCount: 5,
      }}
      season="2026-27"
      checkedAt="2026-12-28T17:13:14Z"
    />);

    expect(screen.getByText(/販売中の料金表は 12 件/)).toBeInTheDocument();
    expect(screen.getByText(/販売開始日あり 9 件/)).toBeInTheDocument();
    expect(screen.getByText("月ごとの割引率の中央値は 10%〜25%")).toBeInTheDocument();
    expect(screen.getByText("特典付きは 5 件")).toBeInTheDocument();
    expect(screen.getByText(/公開データでは分からないこと/)).toBeInTheDocument();
    expect(screen.getByText(/確認日 2026-12-28/)).toBeInTheDocument();
  });

  it("states that no discount is listed when no month has a median", () => {
    render(<MarketSummary
      product={{
        listCount: 0, datedListCount: 0, undatedListCount: 0, sellerCount: 0,
        months: [month("2026-03", null)], firstSaleMonth: [], priceLevelCount: [], withLimitCount: 0, withPerksCount: 0,
      }}
      season="2026-27"
      checkedAt="2026-12-28T00:00:00Z"
    />);

    expect(screen.getByText("割引の掲載はありません")).toBeInTheDocument();
  });
});
