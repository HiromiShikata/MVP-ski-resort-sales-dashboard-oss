import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";

type Product = MarketTicketPrice["products"][keyof MarketTicketPrice["products"]];
export type MarketSummaryProps = {
  product: Product;
  season: string;
  checkedAt: string;
};

export function MarketSummary({ product, season, checkedAt }: MarketSummaryProps) {
  const medians = product.months
    .map((item) => item.discountMedianPercent)
    .filter((value): value is number => value !== null);
  const minMedian = medians.length ? Math.min(...medians) : null;
  const maxMedian = medians.length ? Math.max(...medians) : null;
  return (
    <section className="space-y-2 text-sm">
      <h3 className="font-semibold">分かること</h3>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          販売中の料金表は {product.listCount} 件（販売開始日あり{" "}
          {product.datedListCount} 件）
        </li>
        <li>
          {minMedian === null || maxMedian === null
            ? "割引の掲載はありません"
            : `月ごとの割引率の中央値は ${minMedian}%〜${maxMedian}%`}
        </li>
        <li>特典付きは {product.withPerksCount} 件</li>
      </ul>
      <h3 className="font-semibold">公開データでは分からないこと</h3>
      <p>
        価格ごとの販売枚数は公表されていないため、売上が最大になる時期と金額は出せません。販売記録を登録すると、売上の見込みが出ます
      </p>
      <p className="text-[#565960]">
        {season} season・確認日 {checkedAt.slice(0, 10)}・出典の URL は未登録
      </p>
    </section>
  );
}
