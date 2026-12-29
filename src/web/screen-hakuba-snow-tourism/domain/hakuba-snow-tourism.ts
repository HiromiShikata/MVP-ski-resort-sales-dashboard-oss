import type { JmaMonthlyValue } from "../../../domain/weather/jma-monthly-value";
import type { HakubaObservationMonth } from "../../../domain/weather/hakuba-observation-monthly";
import type { TourismVisitorRecord } from "../../../domain/tourism/hakuba-area-tourism-visitors";

export type TourismMunicipality = TourismVisitorRecord["municipality"];

export const tourismMunicipalities: readonly TourismMunicipality[] = ["白馬村", "小谷村", "大町市"];

export type SeasonSummary = {
  season: string;
  meanTemperatureCelsius: JmaMonthlyValue;
  totalSnowfallCentimeters: JmaMonthlyValue;
  maxSnowDepthCentimeters: JmaMonthlyValue;
};

export type TourismYearRow = {
  calendarYear: number;
  totals: Readonly<Record<TourismMunicipality, number | null>>;
};

const symbolStrength: Readonly<Record<string, number>> = { ")": 1, "]": 2, "///": 3 };

function strongestSymbol(symbols: readonly (JmaMonthlyValue["symbol"])[]): JmaMonthlyValue["symbol"] {
  let strongest: JmaMonthlyValue["symbol"] = null;
  for (const symbol of symbols) {
    if (symbol === null) continue;
    if (strongest === null || symbolStrength[symbol]! > symbolStrength[strongest]!) strongest = symbol;
  }
  return strongest;
}

export function combineMonthlyValues(cells: readonly JmaMonthlyValue[], combine: (values: readonly number[]) => number): JmaMonthlyValue {
  const symbol = strongestSymbol(cells.map((cell) => cell.symbol));
  if (cells.some((cell) => cell.value === null)) return { value: null, symbol };
  return { value: combine(cells.map((cell) => cell.value as number)), symbol };
}

export function sumOf(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function meanOf(values: readonly number[]): number {
  return sumOf(values) / values.length;
}

export function maxOf(values: readonly number[]): number {
  return Math.max(...values);
}

export function summarizeSeasons(months: readonly HakubaObservationMonth[]): SeasonSummary[] {
  const seasons = [...new Set(months.map((month) => month.season))];
  return seasons.map((season) => {
    const rows = months.filter((month) => month.season === season);
    return {
      season,
      meanTemperatureCelsius: combineMonthlyValues(rows.map((row) => row.meanTemperatureCelsius), meanOf),
      totalSnowfallCentimeters: combineMonthlyValues(rows.map((row) => row.totalSnowfallCentimeters), sumOf),
      maxSnowDepthCentimeters: combineMonthlyValues(rows.map((row) => row.maxSnowDepthCentimeters), maxOf),
    };
  });
}

export function tourismYearRows(records: readonly TourismVisitorRecord[]): TourismYearRow[] {
  const years = [...new Set(records.map((record) => record.calendarYear))].sort((a, b) => a - b);
  return years.map((calendarYear) => {
    const totals = { "白馬村": null, "小谷村": null, "大町市": null } as Record<TourismMunicipality, number | null>;
    for (const municipality of tourismMunicipalities) {
      const record = records.find((entry) => entry.municipality === municipality && entry.calendarYear === calendarYear);
      totals[municipality] = record?.totalHundredPersons ?? null;
    }
    return { calendarYear, totals };
  });
}

export function formatOptional(value: number | null, fractionDigits: number): string {
  return value === null ? "" : value.toFixed(fractionDigits);
}

export function formatWithSymbol(cell: JmaMonthlyValue, fractionDigits: number): string {
  const text = formatOptional(cell.value, fractionDigits);
  if (text === "") return cell.symbol === "///" ? "///" : "";
  return cell.symbol === null ? text : `${text} ${cell.symbol}`;
}

export function jmaSymbolMeaning(symbol: JmaMonthlyValue["symbol"]): string | null {
  if (symbol === ")") return "準正常値（許容範囲で欠けているが、上位の統計では正常値と同等に扱う）";
  if (symbol === "]") return "資料不足値（許容範囲を超えて欠けている。値は信用しにくく、通常は上位の統計に用いない）";
  if (symbol === "///") return "欠測または観測を行っていない";
  return null;
}
