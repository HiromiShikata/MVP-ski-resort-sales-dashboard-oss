import type { SalesForecastViewData } from "./sales-forecast";

export function buildSalesForecastExamples(view: SalesForecastViewData): readonly string[] {
  const values = [
    ["予測売上", `${Math.round(view.summary?.totalYen ?? 0) / 10000}万円`],
    ["予測下限", `${Math.round(view.summary?.lowerYen ?? 0) / 10000}万円`],
    ["予測上限", `${Math.round(view.summary?.upperYen ?? 0) / 10000}万円`],
  ].filter((entry): entry is [string, string] => view.summary !== null);
  return values.map(([label, value]) => `「${label}」の「${value}」について教えて`);
}
