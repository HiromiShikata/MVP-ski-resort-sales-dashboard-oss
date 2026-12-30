import type { MonthlyVisitorAverage } from "../../../domain/area-visitor-forecast/monthly-visitor-average";
import type { MarketTicketPrice } from "../../../domain/market-ticket-price/market-ticket-price";

type Product = MarketTicketPrice["products"]["season_pass"];

export function buildSeasonPassSalesPlanExamples({
  product,
  visitorAverages,
}: {
  product: Product | null;
  visitorAverages: readonly MonthlyVisitorAverage[];
}): readonly string[] {
  if (product === null) return [];

  const medians = product.months.filter(
    (month): month is typeof month & { discountMedianPercent: number } =>
      month.discountMedianPercent !== null,
  );
  const examples: string[] = [];
  const largestMedianMonth = medians.reduce(
    (largest, month) =>
      largest === undefined || month.discountMedianPercent > largest.discountMedianPercent
        ? month
        : largest,
    medians[0],
  );
  if (largestMedianMonth !== undefined) {
    examples.push(
      `「月別の料金表」の${largestMedianMonth.month}の「中央値」の「${largestMedianMonth.discountMedianPercent}」について教えて`,
    );
  }

  const firstVisitorAverage = visitorAverages[0];
  if (firstVisitorAverage !== undefined) {
    examples.push(
      `「白馬エリアの来場者数」の${firstVisitorAverage.month}月の「平均（千人）」の「${firstVisitorAverage.averageThousand.toLocaleString("ja-JP", { minimumFractionDigits: 1 })}」について教えて`,
    );
  }

  if (medians.length > 0) {
    const minMedian = Math.min(...medians.map((month) => month.discountMedianPercent));
    const maxMedian = Math.max(...medians.map((month) => month.discountMedianPercent));
    examples.push(
      `「月ごとの割引率の中央値」の「${minMedian}%〜${maxMedian}%」について教えて`,
    );
  }
  return examples;
}
