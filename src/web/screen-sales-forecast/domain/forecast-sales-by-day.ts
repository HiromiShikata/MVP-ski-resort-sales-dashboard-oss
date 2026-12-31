export type DailySales = { date: string; salesYen: number };

export type ForecastDay = {
  date: string;
  expectedYen?: number;
  salesYen: number;
  lowerYen: number;
  upperYen: number;
  weekdayFactor: number;
};

export type SalesForecast = {
  days: ForecastDay[];
  trailingMeanYen: number;
  residualStdYen: number;
  weekdayFactors: number[];
};

export const RANGE_Z_80 = 1.28;
const TRAILING_DAYS = 28;
const DAY_MS = 86_400_000;

function toUtcMs(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

function toIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function forecastSalesByDay(history: DailySales[], horizonDays: number): SalesForecast {
  const empty: SalesForecast = { days: [], trailingMeanYen: 0, residualStdYen: 0, weekdayFactors: [1, 1, 1, 1, 1, 1, 1] };
  if (history.length === 0 || horizonDays <= 0) return empty;

  const sorted = [...history].sort((a, b) => toUtcMs(a.date) - toUtcMs(b.date));
  const window = sorted.slice(-TRAILING_DAYS);
  const trailingMeanYen = window.reduce((sum, day) => sum + day.salesYen, 0) / window.length;
  if (trailingMeanYen <= 0) return { ...empty, days: buildDays(sorted, horizonDays, () => ({ salesYen: 0, factor: 1 }), 0) };

  const weekdaySums = [0, 0, 0, 0, 0, 0, 0];
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  for (const day of window) {
    const weekday = new Date(toUtcMs(day.date)).getUTCDay();
    weekdaySums[weekday] += day.salesYen;
    weekdayCounts[weekday] += 1;
  }
  const weekdayFactors = weekdaySums.map((sum, weekday) =>
    weekdayCounts[weekday] === 0 ? 1 : sum / weekdayCounts[weekday] / trailingMeanYen,
  );

  const squaredResiduals = window.map((day) => {
    const fitted = trailingMeanYen * weekdayFactors[new Date(toUtcMs(day.date)).getUTCDay()];
    return (day.salesYen - fitted) ** 2;
  });
  const residualStdYen = Math.sqrt(squaredResiduals.reduce((sum, value) => sum + value, 0) / window.length);

  const days = buildDays(
    sorted,
    horizonDays,
    (weekday) => ({ salesYen: trailingMeanYen * weekdayFactors[weekday], factor: weekdayFactors[weekday] }),
    residualStdYen,
  );
  return { days, trailingMeanYen, residualStdYen, weekdayFactors };
}

function buildDays(
  sorted: DailySales[],
  horizonDays: number,
  pointFor: (weekday: number) => { salesYen: number; factor: number },
  residualStdYen: number,
): ForecastDay[] {
  const lastMs = toUtcMs(sorted[sorted.length - 1].date);
  const margin = RANGE_Z_80 * residualStdYen;
  return Array.from({ length: horizonDays }, (_, index) => {
    const ms = lastMs + (index + 1) * DAY_MS;
    const point = pointFor(new Date(ms).getUTCDay());
    return {
      date: toIsoDate(ms),
      salesYen: point.salesYen,
      lowerYen: Math.max(0, point.salesYen - margin),
      upperYen: point.salesYen + margin,
      weekdayFactor: point.factor,
    };
  });
}

export function summarizeForecast(forecast: SalesForecast): { totalYen: number; lowerYen: number; upperYen: number } {
  const totalYen = forecast.days.reduce((sum, day) => sum + day.salesYen, 0);
  const margin = RANGE_Z_80 * forecast.residualStdYen * Math.sqrt(forecast.days.length);
  return { totalYen, lowerYen: Math.max(0, totalYen - margin), upperYen: totalYen + margin };
}
