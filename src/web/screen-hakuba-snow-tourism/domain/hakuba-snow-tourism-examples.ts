import { formatWithSymbol } from "./hakuba-snow-tourism";
import type { SeasonSummary } from "./hakuba-snow-tourism";

export function buildHakubaSnowTourismExamples(season: SeasonSummary | undefined): readonly string[] {
  if (season === undefined) return [];
  const seasonLabel = season.season.includes("シーズン") ? season.season : `${season.season}シーズン`;
  const values: readonly [string, string][] = [
    [formatWithSymbol(season.meanTemperatureCelsius, 1), `${seasonLabel}の平均気温は何度ですか`],
    [formatWithSymbol(season.totalSnowfallCentimeters, 0), `${seasonLabel}の降雪の合計は何cmですか`],
    [formatWithSymbol(season.maxSnowDepthCentimeters, 0), `${seasonLabel}の最深積雪は何cmですか`],
  ];
  return values
    .filter(([value]) => value !== null && value !== "" && value !== "—" && value !== "///")
    .map(([, sentence]) => sentence);
}
