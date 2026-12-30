import type { MarketTicketPrice } from "./market-ticket-price";

export const DISCOUNT_MEDIAN_HIGH_PERCENT = 20;
export const FEW_DISCOUNT_LIST_THRESHOLD = 10;

export type MarketMonth =
  MarketTicketPrice["products"][keyof MarketTicketPrice["products"]]["months"][number];

export type DiscountMedianTrend =
  | { kind: "none" }
  | {
      kind: "fall";
      highUntil: string;
      falling: { month: string; medianPercent: number }[];
    }
  | { kind: "other"; highMonthCount: number; lowMonthCount: number };

export function discountMedianTrend(
  months: readonly MarketMonth[],
): DiscountMedianTrend {
  const monthsWithMedian = months.filter(
    (month): month is MarketMonth & { discountMedianPercent: number } =>
      month.discountMedianPercent !== null,
  );
  if (monthsWithMedian.length === 0) return { kind: "none" };

  const firstLowIndex = monthsWithMedian.findIndex(
    (month) => month.discountMedianPercent < DISCOUNT_MEDIAN_HIGH_PERCENT,
  );
  const highMonthCount = monthsWithMedian.filter(
    (month) => month.discountMedianPercent >= DISCOUNT_MEDIAN_HIGH_PERCENT,
  ).length;
  const lowMonthCount = monthsWithMedian.length - highMonthCount;

  if (firstLowIndex <= 0) {
    return { kind: "other", highMonthCount, lowMonthCount };
  }

  const highUntil = monthsWithMedian[firstLowIndex - 1].month;
  const falling: { month: string; medianPercent: number }[] = [];
  for (const month of monthsWithMedian.slice(firstLowIndex)) {
    falling.push({
      month: month.month,
      medianPercent: month.discountMedianPercent,
    });
    if (month.discountMedianPercent === 0) break;
  }
  return { kind: "fall", highUntil, falling };
}

export function fewDiscountListMonths(
  months: readonly MarketMonth[],
): { month: string; discountListCount: number }[] {
  return months
    .filter(
      (month) =>
        month.discountMedianPercent !== null &&
        month.listWithDiscountCount > 0 &&
        month.listWithDiscountCount < FEW_DISCOUNT_LIST_THRESHOLD,
    )
    .map((month) => ({
      month: month.month,
      discountListCount: month.listWithDiscountCount,
    }));
}
