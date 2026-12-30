import type { SalesWeatherRow, SalesSummary } from "./sales-weather-rows";

export function buildDailySalesWeatherExamples(summary: SalesSummary, rows: readonly SalesWeatherRow[]): readonly string[] {
  const latestWeatherRow = [...rows].reverse().find((row) => row.weather !== null);
  const candidates = [
    summary.totalTenThousandYen === null ? null : "この期間の売上の合計はいくらですか",
    summary.bestRow?.salesTenThousandYen === null || summary.bestRow === null ? null : "売上がいちばん多いのはいつですか",
    latestWeatherRow === undefined ? null : `${latestWeatherRow.label}の天気は何ですか`,
    summary.dailyAverageTenThousandYen === null ? null : "1日あたりの平均の売上はいくらですか",
  ];
  return candidates.filter((value): value is string => value !== null).slice(0, 3);
}
