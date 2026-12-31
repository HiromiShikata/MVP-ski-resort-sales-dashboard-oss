import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import marketTicketPrice from "../../../../worker/public-data/market-ticket-price.json";
import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
import { MarketSummary } from "./MarketSummary";

const marketTicketPriceData = marketTicketPrice as unknown as MarketTicketPrice;

const month = (value: string, median: number | null) => ({
  month: value, listCount: 1, listWithDiscountCount: 1, discountMedianPercent: median,
  discountMinPercent: median, discountMaxPercent: median, listWithPerksCount: 0,
});

describe("MarketSummary", () => {
  afterEach(cleanup);
  it("computes the counts and the median range from the product months", () => {
    render(<MarketSummary
      registrationGuidanceReleased={true}
      product={{
        listCount: 12, datedListCount: 9, undatedListCount: 3, sellerCount: 4,
        months: [month("2026-03", 10), month("2026-04", 25), month("2026-05", null)],
        firstSaleMonth: [], priceLevelCount: [], withLimitCount: 0, withPerksCount: 5,
      }}
      ticketLabel="シーズン券"
      season="2026-27"
      checkedAt="2026-12-28T17:13:14Z"
      visitorAverages={[{ month: 2, averageThousand: 262.4 }, { month: 1, averageThousand: 261 }]}
    />);

    expect(screen.getByText(/販売中の料金表は 12 件/)).toBeInTheDocument();
    expect(screen.getByText(/販売開始日あり 9 件/)).toBeInTheDocument();
    expect(screen.getByText("月ごとの割引率の中央値は 10%〜25%")).toBeInTheDocument();
    expect(screen.getByText("特典付きは 5 件")).toBeInTheDocument();
    expect(screen.getByText(/公開データでは分からないこと/)).toBeInTheDocument();
    expect(screen.getByText("完売した時期は、公表している販売者が少ないため、傾向を出せません。")).toBeInTheDocument();
    expect(screen.getByText(/確認日 2026-12-29/)).toBeInTheDocument();
    expect(screen.getByText("価格ごとの販売枚数は公表されていないため、売上が最大になる時期と金額は出せません。販売記録を登録すると、売上の見込みが出ます。")).toBeInTheDocument();
    expect(screen.getByText("白馬エリアの来場者数が多い月は 2月（平均 262.4 千人）と 1月（平均 261.0 千人）")).toBeInTheDocument();
    expect(screen.getByText(/シーズン券の販売中の料金表（販売者の公式サイト）12 件（4 社）/)).toBeInTheDocument();
  });

  it.each([
    {
      name: "season pass falling trend and few-list months",
      product: marketTicketPriceData.products.season_pass,
      ticketLabel: "シーズン券",
      trend: "割引率の中央値は2026年9月まで20%以上で、10月18.2%、11月15.8%、12月9.1%、2027年1月0%と下がります。",
      fewLists: "件数の少ない月（割引の掲載が10件未満）: 2026年3月 5件、2026年4月 5件、2026年5月 5件、2026年6月 5件、2026年7月 9件、2027年2月 9件、2027年3月 2件。",
    },
    {
      name: "advance ticket other trend and few-list months",
      product: marketTicketPriceData.products.advance_ticket,
      ticketLabel: "前売り券",
      trend: "割引率の中央値が20%以上の月は3か月、20%未満の月は5か月です。",
      fewLists: "件数の少ない月（割引の掲載が10件未満）: 2027年1月 1件、2027年2月 1件、2027年3月 1件。",
    },
  ])("renders the $name before the existing heading", ({ product, ticketLabel, trend, fewLists }) => {
    render(
      <MarketSummary
        registrationGuidanceReleased={true}
        product={product}
        ticketLabel={ticketLabel}
        season="2026-27"
        checkedAt="2026-12-28T17:13:14Z"
        visitorAverages={[]}
      />,
    );

    const section = screen.getByRole("heading", { name: "分かること" }).parentElement;
    expect(section?.firstElementChild).toHaveTextContent(trend);
    expect(section?.firstElementChild?.nextElementSibling).toHaveTextContent(fewLists);
    expect(screen.getByText("分かること")).toBeInTheDocument();
  });

  it("states that no discount is listed when no month has a median", () => {
    render(<MarketSummary
      registrationGuidanceReleased={true}
      product={{
        listCount: 0, datedListCount: 0, undatedListCount: 0, sellerCount: 0,
        months: [month("2026-03", null)], firstSaleMonth: [], priceLevelCount: [], withLimitCount: 0, withPerksCount: 0,
      }}
      ticketLabel="前売り券"
      season="2026-27"
      checkedAt="2026-12-28T00:00:00Z"
      visitorAverages={[]}
    />);

    expect(screen.getByText("割引の掲載はありません")).toBeInTheDocument();
    expect(screen.getByText("白馬エリアの来場者数の月別の平均は出せません")).toBeInTheDocument();
    expect(screen.queryByText(/割引率の中央値が20%以上/)).not.toBeInTheDocument();
    expect(screen.queryByText(/件数の少ない月/)).not.toBeInTheDocument();
  });

  it.each([
    { registrationGuidanceReleased: false, expected: "販売記録を登録すると、売上の見込みが出ます" },
    { registrationGuidanceReleased: true, expected: "販売記録を登録すると、売上の見込みが出ます。" },
  ])("renders the public-data limitation sentence in the switch=$registrationGuidanceReleased state", ({ registrationGuidanceReleased, expected }) => {
    render(<MarketSummary
      registrationGuidanceReleased={registrationGuidanceReleased}
      product={{ listCount: 0, datedListCount: 0, undatedListCount: 0, sellerCount: 0, months: [], firstSaleMonth: [], priceLevelCount: [], withLimitCount: 0, withPerksCount: 0 }}
      ticketLabel="前売り券"
      season="2026-27"
      checkedAt="2026-12-28T00:00:00Z"
      visitorAverages={[]}
    />);
    const limitation = screen.getByRole("heading", { name: "公開データでは分からないこと" }).nextElementSibling;
    expect(limitation?.textContent).toBe(`価格ごとの販売枚数は公表されていないため、売上が最大になる時期と金額は出せません。${expected}`);
  });
});
