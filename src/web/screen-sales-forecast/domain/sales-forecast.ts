import type { ForecastDay, SalesForecast } from "./forecast-sales-by-day";
import type { SalesHistory } from "./sales-history";

export type ChartPoint = {
  label: string;
  actual: number | null;
  forecast: number | null;
  range: [number, number] | null;
};

export type FactorEffect = { name: string; detail: string; effectPercent: number | null };
export type ExplanationView = string | { kind: "daily_limit_reached" | "error" | "insufficient_history"; message: string };

export type SalesForecastViewData = {
  history: SalesHistory;
  forecast: SalesForecast;
  summary: { totalYen: number; lowerYen: number; upperYen: number } | null;
  chartData: ChartPoint[];
  crowdedDays: ForecastDay[];
  factors: FactorEffect[];
  rangeLabel: string;
  boundaryLabel: string;
  explanation?: ExplanationView | null;
};
