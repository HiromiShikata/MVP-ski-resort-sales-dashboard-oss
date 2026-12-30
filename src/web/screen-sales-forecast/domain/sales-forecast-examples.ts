import type { SalesForecastViewData } from "./sales-forecast";

export function formatSalesForecastManYen(yen: number): string {
  return Math.round(yen / 10_000).toLocaleString("ja-JP");
}

export function buildSalesForecastExamples(view: SalesForecastViewData): readonly string[] {
  if (view.summary === null) return [];
  const rangeValue = `${formatSalesForecastManYen(view.summary.lowerYen)}〜${formatSalesForecastManYen(view.summary.upperYen)} 万円（80%）`;
  const candidates = [
    `「来週の予測売上（${view.rangeLabel}）」の「${formatSalesForecastManYen(view.summary.totalYen)} 万円」について教えて`,
    `「予測範囲」の「${rangeValue}」について教えて`,
    ...view.factors.map((factor) => `「${factor.name}」の「${factor.detail}」について教えて`),
  ];
  return candidates.slice(0, 3);
}
