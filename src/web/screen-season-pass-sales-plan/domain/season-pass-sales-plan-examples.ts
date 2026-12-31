import type { MonthlyVisitorAverage } from "../../../domain/area-visitor-forecast/monthly-visitor-average";
import type { MarketTicketPrice } from "../../../domain/market-ticket-price/market-ticket-price";
import { discountMedianTrend } from "../../../domain/market-ticket-price/discount-median-trend";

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
    examples.push("割引がいちばん大きいのは何月ですか");
  }

  if (discountMedianTrend(product.months).kind === "fall") examples.push("割引はいつから小さくなりますか");
  if (visitorAverages.length > 0) examples.push("来場者がいちばん多いのは何月ですか");
  return examples;
}
