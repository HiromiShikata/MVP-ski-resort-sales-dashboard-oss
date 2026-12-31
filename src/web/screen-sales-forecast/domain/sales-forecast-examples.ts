import type { SalesForecastViewData } from "./sales-forecast";

export function formatSalesForecastManYen(yen: number): string {
  return Math.round(yen / 10_000).toLocaleString("ja-JP");
}

export function buildSalesForecastExamples(view: SalesForecastViewData): readonly string[] {
  if (view.summary === null) return [];
  return [
    "来週の予測売上はいくらですか",
    "来週の予測の範囲はいくらからいくらですか",
    "来週の予測はいつからいつまでですか",
  ];
}
