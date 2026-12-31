import type { FacilityComparison } from "./facility-comparison";

export function buildFacilityComparisonExamples(comparison: FacilityComparison): readonly string[] {
  const candidates = [
    comparison.summary.salesManYen === null ? null : `直近${comparison.periodDays}日の売上の合計はいくらですか`,
    comparison.summary.visitorCount === null ? null : `直近${comparison.periodDays}日の来場者数の合計は何人ですか`,
    comparison.rows.some((row) => row.salesManYen !== null) ? "売上がいちばん多い施設はどれですか" : null,
  ];
  return candidates.filter((value): value is string => value !== null);
}
