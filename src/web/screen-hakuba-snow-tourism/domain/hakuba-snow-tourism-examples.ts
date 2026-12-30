import { formatWithSymbol } from "./hakuba-snow-tourism";
import type { SeasonSummary } from "./hakuba-snow-tourism";

export function buildHakubaSnowTourismExamples(season: SeasonSummary | undefined): readonly string[] {
  if (season === undefined) return [];
  const values = [
    ["平均気温（℃）", formatWithSymbol(season.meanTemperatureCelsius, 1)],
    ["降雪の合計（cm）", formatWithSymbol(season.totalSnowfallCentimeters, 0)],
    ["最深積雪（cm）", formatWithSymbol(season.maxSnowDepthCentimeters, 0)],
  ].filter((entry): entry is [string, string] => entry[1] !== null);
  return values.filter(([, value]) => value !== "" && value !== "—").map(([label, value]) => `「${season.season}」の「${label}」の「${value}」について教えて`);
}
