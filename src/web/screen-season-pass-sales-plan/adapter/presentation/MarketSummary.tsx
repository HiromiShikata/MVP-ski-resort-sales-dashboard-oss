import { japaneseDateOfInstant } from "../../../../shared/business-date";
import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
import type { MonthlyVisitorAverage } from "../../../../domain/area-visitor-forecast/monthly-visitor-average";
import {
  discountMedianTrend,
  fewDiscountListMonths,
} from "../../../../domain/market-ticket-price/discount-median-trend";

type Product = MarketTicketPrice["products"][keyof MarketTicketPrice["products"]];
export type MarketSummaryProps = {
  product: Product;
  ticketLabel: string;
  season: string;
  checkedAt: string;
  visitorAverages: readonly MonthlyVisitorAverage[];
  registrationGuidanceReleased?: boolean;
};

export function MarketSummary({
  product,
  ticketLabel,
  season,
  checkedAt,
  visitorAverages,
  registrationGuidanceReleased = false,
}: MarketSummaryProps) {
  const medians = product.months
    .map((item) => item.discountMedianPercent)
    .filter((value): value is number => value !== null);
  const minMedian = medians.length ? Math.min(...medians) : null;
  const maxMedian = medians.length ? Math.max(...medians) : null;
  const trend = discountMedianTrend(product.months);
  const fewMonths = fewDiscountListMonths(product.months);
  const [firstPeak, secondPeak] = visitorAverages;
  const formatMonth = (value: string) => {
    const [year, month] = value.split("-");
    return { year, month: Number(month) };
  };
  const trendParagraph =
    trend.kind === "fall"
      ? (() => {
          const highUntil = formatMonth(trend.highUntil);
          const falling = trend.falling
            .map((entry) => {
              const month = formatMonth(entry.month);
              const label =
                month.year === highUntil.year
                  ? `${month.month}月`
                  : `${month.year}年${month.month}月`;
              return `${label}${entry.medianPercent}%`;
            })
            .join("、");
          return `割引率の中央値は${highUntil.year}年${highUntil.month}月まで20%以上で、${falling}と下がります。`;
        })()
      : trend.kind === "other"
        ? `割引率の中央値が20%以上の月は${trend.highMonthCount}か月、20%未満の月は${trend.lowMonthCount}か月です。`
        : null;
  const fewMonthsParagraph = fewMonths.length
    ? `件数の少ない月（割引の掲載が10件未満）: ${fewMonths
        .map((entry) => {
          const month = formatMonth(entry.month);
          return `${month.year}年${month.month}月 ${entry.discountListCount}件`;
        })
        .join("、")}。`
    : null;
  return (
    <section className="space-y-2 text-sm">
      {trendParagraph !== null && <p>{trendParagraph}</p>}
      {fewMonthsParagraph !== null && <p>{fewMonthsParagraph}</p>}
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
        <li>
          {firstPeak === undefined || secondPeak === undefined
            ? "白馬エリアの来場者数の月別の平均は出せません"
            : `白馬エリアの来場者数が多い月は ${firstPeak.month}月（平均 ${firstPeak.averageThousand.toFixed(1)} 千人）と ${secondPeak.month}月（平均 ${secondPeak.averageThousand.toFixed(1)} 千人）`}
        </li>
      </ul>
      <h3 className="font-semibold">公開データでは分からないこと</h3>
      <p>
        価格ごとの販売枚数は公表されていないため、売上が最大になる時期と金額は出せません。販売記録を登録すると、売上の見込みが出ます{registrationGuidanceReleased ? "。" : ""}
      </p>
      <p>完売した時期は、公表している販売者が少ないため、傾向を出せません。</p>
      <p className="text-[#565960]">
        出典: {ticketLabel}の販売中の料金表（販売者の公式サイト）{product.listCount} 件（{product.sellerCount} 社）、{season}シーズン、確認日 {registrationGuidanceReleased ? japaneseDateOfInstant(checkedAt) : checkedAt.slice(0, 10)}。販売者の名前は出していません
      </p>
    </section>
  );
}
