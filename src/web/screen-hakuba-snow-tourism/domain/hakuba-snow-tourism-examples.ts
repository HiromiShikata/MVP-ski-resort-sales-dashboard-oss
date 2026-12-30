import { formatWithSymbol } from "./hakuba-snow-tourism";
import type { SeasonSummary } from "./hakuba-snow-tourism";

export function buildHakubaSnowTourismExamples(season: SeasonSummary | undefined): readonly string[] {
  if (season === undefined) return [];
  const seasonLabel = season.season.includes("シーズン") ? season.season : `${season.season}シーズン`;
  const values = [
    formatWithSymbol(season.meanTemperatureCelsius, 1),
    formatWithSymbol(season.totalSnowfallCentimeters, 0),
    formatWithSymbol(season.maxSnowDepthCentimeters, 0),
  ].map((value, index) => value === "" || value === "—" || value === "///" ? null : [
    `${seasonLabel}の平均気温は何度ですか`,
    `${seasonLabel}の降雪の合計は何cmですか`,
    `${seasonLabel}の最深積雪は何cmですか`,
  ][index]);
  return values.filter((value): value is string => value !== null && value !== "" && value !== "—");
}
