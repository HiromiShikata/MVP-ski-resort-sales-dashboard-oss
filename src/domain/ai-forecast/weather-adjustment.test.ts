import { describe, expect, it } from "vitest";
import { applyTemperatureAdjustment, fitTemperatureAdjustment, minimumWeatherSamples } from "./weather-adjustment";
import type { DailySalesTotal, ForecastDay } from "./sales-forecast";

/** Builds n consecutive days ending 2026-12-21 whose sales are a weekday value plus 100 yen per degree above 0. */
function history(n: number, salesFor: (index: number, date: string) => number): DailySalesTotal[] {
  return Array.from({ length: n }, (_, index) => {
    const date = new Date(Date.parse("2026-12-21T00:00:00Z") - index * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return { date, salesYen: salesFor(index, date) };
  });
}

describe("fitTemperatureAdjustment", () => {
  it("recovers the yen-per-degree slope of the residuals, ignoring the weekday pattern", () => {
    const days = history(20, (index, date) => {
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      const temperature = index % 6;
      return 1000 + weekday * 200 + 100 * temperature;
    });
    const observed = days.map((day, index) => ({ date: day.date, temperatureMaxCelsius: index % 6 }));

    const fit = fitTemperatureAdjustment(days, observed);

    expect(fit).toMatchObject({ applied: true, sampleDays: 20 });
    if (!fit.applied) throw new Error("expected fit");
    expect(fit.slopeYenPerCelsius).toBeCloseTo(100, 6);
  });

  it("is not applied when there are too few paired days, and says why", () => {
    const days = history(minimumWeatherSamples - 1, (index) => 1000 + index);
    const observed = days.map((day, index) => ({ date: day.date, temperatureMaxCelsius: index }));

    const fit = fitTemperatureAdjustment(days, observed);

    expect(fit).toEqual({ applied: false, reason: `気温と売上が揃った日が${minimumWeatherSamples}日未満のため補正していません（${minimumWeatherSamples - 1}日）`, sampleDays: minimumWeatherSamples - 1 });
  });

  it("is not applied when the observed temperature has no spread", () => {
    const days = history(20, (index) => 1000 + index);
    const observed = days.map((day) => ({ date: day.date, temperatureMaxCelsius: 5 }));

    expect(fitTemperatureAdjustment(days, observed)).toEqual({ applied: false, reason: "観測気温に差がないため補正していません", sampleDays: 20 });
  });

  it("uses only days that have an observed temperature", () => {
    const days = history(20, (index) => 1000 + index);

    expect(fitTemperatureAdjustment(days, []).sampleDays).toBe(0);
  });
});

describe("applyTemperatureAdjustment", () => {
  const days: ForecastDay[] = [
    { date: "2026-12-23", expectedYen: 1000, lowYen: 800, highYen: 1200 },
    { date: "2026-12-24", expectedYen: 1000, lowYen: 800, highYen: 1200 },
  ];
  const applied = { applied: true as const, slopeYenPerCelsius: 100, meanObservedMaxCelsius: 5, sampleDays: 20 };

  it("shifts a day with a JMA maximum by slope times the difference from the observed mean", () => {
    const result = applyTemperatureAdjustment(days, new Map([["2026-12-23", 7]]), applied);

    expect(result[0]).toEqual({ date: "2026-12-23", expectedYen: 1200, lowYen: 1000, highYen: 1400, weatherShiftYen: 200 });
  });

  it("leaves a day without a JMA maximum unadjusted and reports no shift", () => {
    const result = applyTemperatureAdjustment(days, new Map([["2026-12-23", 7]]), applied);

    expect(result[1]).toEqual({ ...days[1], weatherShiftYen: null });
  });

  it("leaves every day unadjusted when the fit was not applied", () => {
    const result = applyTemperatureAdjustment(days, new Map([["2026-12-23", 7]]), { applied: false, reason: "x", sampleDays: 3 });

    expect(result.every((day) => day.weatherShiftYen === null)).toBe(true);
    expect(result[0]).toEqual({ ...days[0], weatherShiftYen: null });
  });

  it("never lets a shifted value go below zero", () => {
    const result = applyTemperatureAdjustment(days, new Map([["2026-12-23", -50]]), applied);

    expect(result[0]?.expectedYen).toBe(0);
    expect(result[0]?.lowYen).toBe(0);
  });
});
