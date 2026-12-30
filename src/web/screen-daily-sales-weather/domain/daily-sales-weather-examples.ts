import type { SalesWeatherRow, SalesSummary } from "./sales-weather-rows";

function question(label: string, value: string): string {
  return `「${label}」の「${value}」について教えて`;
}

export function buildDailySalesWeatherExamples(summary: SalesSummary, rows: readonly SalesWeatherRow[]): readonly string[] {
  const format = new Intl.NumberFormat("ja-JP");
  const latestWeatherRow = [...rows].reverse().find((row) => row.weather !== null);
  const salesCandidates = rows.flatMap((row) => row.salesTenThousandYen === null ? [] : [question(row.label, `${format.format(row.salesTenThousandYen)} 万円`)]);
  const candidates = [
    summary.totalTenThousandYen === null ? null : question("期間の売上合計", `${format.format(summary.totalTenThousandYen)} 万円`),
    summary.bestRow?.salesTenThousandYen === null || summary.bestRow === null ? null : question(summary.bestRow.label, `${format.format(summary.bestRow.salesTenThousandYen)} 万円`),
    latestWeatherRow === undefined ? null : question(latestWeatherRow.label, latestWeatherRow.weather ?? ""),
    summary.dailyAverageTenThousandYen === null ? null : question("1日あたりの平均", `${format.format(summary.dailyAverageTenThousandYen)} 万円`),
    ...salesCandidates,
  ].filter((value): value is string => value !== null);
  return [...new Set(candidates)].slice(0, 3);
}
