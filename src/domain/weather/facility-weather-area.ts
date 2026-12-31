export type JmaObservationStation = { precNo: string; blockNo: string; name: string; pageKind: "amedas" | "local" };
export type JmaForecastArea = {
  code: string;
  name: string;
  forecastCode: string;
  forecastName: string;
  observationStation: JmaObservationStation;
};

const jmaForecastAreas: readonly JmaForecastArea[] = [
  { code: "200000", name: "長野県", forecastCode: "200000", forecastName: "長野県", observationStation: { precNo: "48", blockNo: "47610", name: "長野", pageKind: "local" } },
  { code: "hakuba", name: "白馬エリア", forecastCode: "200000", forecastName: "長野県", observationStation: { precNo: "48", blockNo: "0396", name: "白馬", pageKind: "amedas" } },
  { code: "150000", name: "新潟県", forecastCode: "150000", forecastName: "新潟県", observationStation: { precNo: "54", blockNo: "47604", name: "新潟", pageKind: "local" } },
  { code: "070000", name: "福島県", forecastCode: "070000", forecastName: "福島県", observationStation: { precNo: "36", blockNo: "47595", name: "福島", pageKind: "local" } },
  { code: "016000", name: "北海道石狩", forecastCode: "016000", forecastName: "北海道石狩", observationStation: { precNo: "14", blockNo: "47412", name: "札幌", pageKind: "local" } },
];

export function isJmaForecastAreaCode(code: string): boolean {
  return jmaForecastAreas.some((area) => area.code === code);
}

export function findJmaForecastArea(code: string): JmaForecastArea | null {
  return jmaForecastAreas.find((area) => area.code === code) ?? null;
}

export function jmaForecastUrl(area: JmaForecastArea): string {
  return `https://www.jma.go.jp/bosai/forecast/data/forecast/${area.forecastCode}.json`;
}

export function jmaDailyObservationUrl(station: JmaObservationStation, year: number, month: number): string {
  const page = station.pageKind === "amedas" ? "daily_a1" : "daily_s1";
  return `https://www.data.jma.go.jp/stats/etrn/view/${page}.php?prec_no=${station.precNo}&block_no=${station.blockNo}&year=${year}&month=${month}&day=1&view=p1`;
}
