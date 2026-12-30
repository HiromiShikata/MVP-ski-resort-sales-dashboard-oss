import type { FacilityComparison } from "./facility-comparison";

function question(label: string, value: string): string {
  return `「${label}」の「${value}」について教えて`;
}

export function buildFacilityComparisonExamples(comparison: FacilityComparison): readonly string[] {
  const format = new Intl.NumberFormat("ja-JP");
  const candidates = [
    comparison.summary.salesManYen === null ? null : question(`直近${comparison.periodDays}日 売上 合計`, `${format.format(comparison.summary.salesManYen)} 万円`),
    comparison.summary.visitorCount === null ? null : question("来場者数 合計", `${format.format(comparison.summary.visitorCount)} 人`),
    ...comparison.rows.flatMap((row) => row.salesManYen === null ? [] : [question("施設別 比較", row.facilityName), question("施設別 売上", `${format.format(row.salesManYen)} 万円`)]),
  ].filter((value): value is string => value !== null);
  return [...new Set(candidates)].slice(0, 3);
}
