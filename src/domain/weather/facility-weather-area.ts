export type JmaObservationStation = { precNo: string; blockNo: string; name: string };
export type JmaForecastArea = { code: string; name: string; observationStation: JmaObservationStation };

/** The JMA forecast areas a facility can be registered under, each with the observation station used for past days. */
const jmaForecastAreas: readonly JmaForecastArea[] = [
  { code: "200000", name: "長野県", observationStation: { precNo: "48", blockNo: "47610", name: "長野" } },
  { code: "150000", name: "新潟県", observationStation: { precNo: "54", blockNo: "47604", name: "新潟" } },
  { code: "070000", name: "福島県", observationStation: { precNo: "36", blockNo: "47595", name: "福島" } },
  { code: "016000", name: "北海道石狩", observationStation: { precNo: "14", blockNo: "47412", name: "札幌" } },
];

export function isJmaForecastAreaCode(code: string): boolean {
  return jmaForecastAreas.some((area) => area.code === code);
}

export function findJmaForecastArea(code: string): JmaForecastArea | null {
  return jmaForecastAreas.find((area) => area.code === code) ?? null;
}

export function jmaForecastUrl(area: JmaForecastArea): string {
  return `https://www.jma.go.jp/bosai/forecast/data/forecast/${area.code}.json`;
}

export function jmaDailyObservationUrl(station: JmaObservationStation, year: number, month: number): string {
  return `https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?prec_no=${station.precNo}&block_no=${station.blockNo}&year=${year}&month=${month}&day=1&view=p1`;
}
