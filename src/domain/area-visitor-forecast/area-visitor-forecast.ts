export type ForecastMonth = number | "total";
export type RevenueGrowthRatioRow = {
  fiscalYear: string;
  predictedGrowthPreseasonRatio: number;
  predictedGrowthVisitorsRatio: number;
  predictedGrowthNaiveRatio: number | null;
  actualGrowthRatio: number;
};
export type AreaVisitorForecast = {
  area: string;
  unit: string;
  history: {
    season: string;
    months: { month: number; visitorsThousand: number }[];
    totalThousand: number;
  }[];
  forecast: {
    season: string;
    createdAt: string;
    method: string;
    months: {
      month: ForecastMonth;
      meanThousand: number;
      lowThousand: number;
      highThousand: number;
      actualThousand: number | null;
    }[];
  };
  accuracy: {
    method: string;
    month: ForecastMonth;
    meanAbsoluteErrorPercentRecent4: number;
    meanErrorPercentRecent4: number;
    meanAbsoluteErrorPercentAll: number;
    seasonCountAll: number;
  }[];
  backtestTotals: {
    method: string;
    season: string;
    predictedThousand: number;
    actualThousand: number;
    errorPercent: number;
  }[];
  revenueCheck: {
    rows: RevenueGrowthRatioRow[];
  };
  savedForecasts: {
    key: string;
    area: string;
    period: string;
    unit: string;
    forecast: number;
    savedAt: string;
    actual: number | null;
  }[];
};
const numberOrNull = (value: unknown): boolean =>
  value === null || (typeof value === "number" && Number.isFinite(value));
const isRevenueGrowthRatioRow = (item: unknown): item is RevenueGrowthRatioRow => {
  if (typeof item !== "object" || item === null) return false;
  const row = item as Record<string, unknown>;
  return (
    typeof row.fiscalYear === "string" &&
    typeof row.predictedGrowthPreseasonRatio === "number" &&
    typeof row.predictedGrowthVisitorsRatio === "number" &&
    numberOrNull(row.predictedGrowthNaiveRatio) &&
    typeof row.actualGrowthRatio === "number"
  );
};
export function parseAreaVisitorForecast(
  json: unknown,
): { ok: true; value: AreaVisitorForecast } | { ok: false; reason: string } {
  if (typeof json !== "object" || json === null)
    return { ok: false, reason: "object required" };
  const root = json as Record<string, unknown>;
  if (
    typeof root.area !== "string" ||
    typeof root.unit !== "string" ||
    !Array.isArray(root.history) ||
    typeof root.forecast !== "object" ||
    root.forecast === null ||
    !Array.isArray(root.accuracy) ||
    !Array.isArray(root.backtestTotals) ||
    typeof root.revenueCheck !== "object" ||
    root.revenueCheck === null ||
    !Array.isArray(root.savedForecasts)
  )
    return { ok: false, reason: "invalid root" };
  const forecast = root.forecast as Record<string, unknown>;
  if (
    typeof forecast.season !== "string" ||
    typeof forecast.createdAt !== "string" ||
    typeof forecast.method !== "string" ||
    !Array.isArray(forecast.months)
  )
    return { ok: false, reason: "invalid forecast" };
  if (
    forecast.months.some(
      (item) =>
        typeof item !== "object" ||
        item === null ||
        (typeof (item as Record<string, unknown>).month !== "number" &&
          (item as Record<string, unknown>).month !== "total") ||
        !numberOrNull((item as Record<string, unknown>).meanThousand) ||
        !numberOrNull((item as Record<string, unknown>).lowThousand) ||
        !numberOrNull((item as Record<string, unknown>).highThousand) ||
        !numberOrNull((item as Record<string, unknown>).actualThousand),
    )
  )
    return { ok: false, reason: "invalid forecast month" };
  const revenueCheck = root.revenueCheck as Record<string, unknown>;
  if (
    !Array.isArray(revenueCheck.rows) ||
    !revenueCheck.rows.every(isRevenueGrowthRatioRow)
  )
    return { ok: false, reason: "invalid revenue check" };
  if (
    root.savedForecasts.some(
      (item) =>
        typeof item !== "object" ||
        item === null ||
        (item as Record<string, unknown>).actual !== null,
    )
  )
    return { ok: false, reason: "invalid saved actual" };
  return { ok: true, value: root as unknown as AreaVisitorForecast };
}
