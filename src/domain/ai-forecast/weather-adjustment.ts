import type { DailySalesTotal, ForecastDay } from "./sales-forecast";

/** Days with both a registered sales total and an observed maximum temperature needed before the fit is used. */
export const minimumWeatherSamples = 14;

export type ObservedTemperature = { date: string; temperatureMaxCelsius: number };

export type WeatherAdjustment =
  | { applied: true; slopeYenPerCelsius: number; meanObservedMaxCelsius: number; sampleDays: number }
  | { applied: false; reason: string; sampleDays: number };

export type AdjustedForecastDay = ForecastDay & {
  /** The yen shift the observed-temperature fit added to this day, or null when the day was not adjusted. */
  weatherShiftYen: number | null;
};

function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Fits how much daily sales move per degree of observed maximum temperature. Within each weekday, sales and temperature are
 * centred on their own means, so the weekday pattern does not masquerade as a weather effect; the slope is the
 * least-squares fit of the centred values. Without enough paired days, or with no temperature spread, the fit is not applied and the
 * reason is returned.
 */
export function fitTemperatureAdjustment(history: readonly DailySalesTotal[], observed: readonly ObservedTemperature[]): WeatherAdjustment {
  const temperatureByDate = new Map(observed.map((entry) => [entry.date, entry.temperatureMaxCelsius]));
  const samples = history
    .filter((entry) => temperatureByDate.has(entry.date))
    .map((entry) => ({ weekday: weekdayOf(entry.date), salesYen: entry.salesYen, temperature: temperatureByDate.get(entry.date) ?? 0 }));
  const sampleDays = samples.length;
  if (sampleDays < minimumWeatherSamples) {
    return { applied: false, reason: `気温と売上が揃った日が${minimumWeatherSamples}日未満のため補正していません（${sampleDays}日）`, sampleDays };
  }
  const groups = new Map<number, typeof samples>();
  for (const sample of samples) groups.set(sample.weekday, [...(groups.get(sample.weekday) ?? []), sample]);
  const centred = [...groups.values()].flatMap((group) => {
    const salesMean = mean(group.map((sample) => sample.salesYen));
    const temperatureMean = mean(group.map((sample) => sample.temperature));
    return group.map((sample) => ({ sales: sample.salesYen - salesMean, temperature: sample.temperature - temperatureMean }));
  });
  const meanTemperature = mean(samples.map((sample) => sample.temperature));
  const variance = centred.reduce((sum, entry) => sum + entry.temperature ** 2, 0);
  if (variance === 0) {
    return { applied: false, reason: "観測気温に差がないため補正していません", sampleDays };
  }
  const covariance = centred.reduce((sum, entry) => sum + entry.temperature * entry.sales, 0);
  return { applied: true, slopeYenPerCelsius: covariance / variance, meanObservedMaxCelsius: meanTemperature, sampleDays };
}

/**
 * Shifts each forecast day by slope times (forecast maximum minus mean observed maximum). A day without a JMA maximum,
 * or any day when the fit was not applied, keeps the statistical value with weatherShiftYen set to null.
 */
export function applyTemperatureAdjustment(
  days: readonly ForecastDay[],
  forecastMaxByDate: ReadonlyMap<string, number | null>,
  adjustment: WeatherAdjustment,
): AdjustedForecastDay[] {
  return days.map((day) => {
    const forecastMax = forecastMaxByDate.get(day.date) ?? null;
    if (!adjustment.applied || forecastMax === null || day.expectedYen === null) {
      return { ...day, weatherShiftYen: null };
    }
    const shift = Math.round(adjustment.slopeYenPerCelsius * (forecastMax - adjustment.meanObservedMaxCelsius));
    return {
      date: day.date,
      expectedYen: Math.max(0, day.expectedYen + shift),
      lowYen: day.lowYen === null ? null : Math.max(0, day.lowYen + shift),
      highYen: day.highYen === null ? null : Math.max(0, day.highYen + shift),
      weatherShiftYen: shift,
    };
  });
}
