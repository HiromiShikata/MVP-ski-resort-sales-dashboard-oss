import type { SeasonSummary } from "./hakuba-snow-tourism";

export function buildHakubaSnowTourismExamples(season: SeasonSummary | undefined): readonly string[] {
  const values = [
    ["平均気温", season?.meanTemperatureCelsius.value === null || season?.meanTemperatureCelsius.value === undefined ? null : `${season.meanTemperatureCelsius.value}℃`],
    ["降雪量", season?.totalSnowfallCentimeters.value === null || season?.totalSnowfallCentimeters.value === undefined ? null : `${season.totalSnowfallCentimeters.value}cm`],
    ["最大積雪深", season?.maxSnowDepthCentimeters.value === null || season?.maxSnowDepthCentimeters.value === undefined ? null : `${season.maxSnowDepthCentimeters.value}cm`],
  ].filter((entry): entry is [string, string] => entry[1] !== null);
  return values.map(([label, value]) => `「${label}」の「${value}」について教えて`);
}
