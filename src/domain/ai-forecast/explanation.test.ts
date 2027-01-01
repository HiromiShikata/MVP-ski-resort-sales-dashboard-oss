import { describe, expect, it } from "vitest";
import { buildExplanationMessages, explanationModelId, forecastDirection } from "./explanation";
import { isWithinWorkersAiInputBudget } from "../workers-ai/input-budget";

describe("buildExplanationMessages", () => {
  it.each([
    {
      name: "flat forecast",
      days: [
        { date: "2026-12-20", expectedYen: 100, lowYen: 80, highYen: 120, weatherShiftYen: 0 },
        { date: "2026-12-21", expectedYen: 100, lowYen: 80, highYen: 120, weatherShiftYen: null },
      ],
      expectedSentence: "翌週の1日の売上は、最初の日も最後の日も【額】円で、横ばいと見込まれます。",
      expectedSalesDirection: "横ばい",
      expectedWeatherShiftDirection: null,
      expectedWeatherSentence: "気象による補正は0円です。",
    },
    {
      name: "decrease forecast with zero weather shift",
      days: [
        { date: "2026-12-20", expectedYen: 200, lowYen: 180, highYen: 220, weatherShiftYen: 0 },
        { date: "2026-12-21", expectedYen: 100, lowYen: 80, highYen: 120, weatherShiftYen: 0 },
      ],
      expectedSentence: "翌週の1日の売上は【最初の日の額】円から【最後の日の額】円へ減少すると見込まれます。",
      expectedSalesDirection: "減少",
      expectedWeatherShiftDirection: null,
      expectedWeatherSentence: "気象による補正は0円です。",
    },
  ])("uses direction-specific sentence templates for $name", ({ days, expectedSentence, expectedSalesDirection, expectedWeatherShiftDirection, expectedWeatherSentence }) => {
    const messages = buildExplanationMessages({ facilityName: "施設", sampleDays: 28, days, jma: null, adjustment: { applied: true, slopeYenPerCelsius: 100, meanObservedMaxCelsius: 0, sampleDays: 5 } });
    const payload = JSON.parse(messages[1].content) as { statisticalForecast: { salesDirection?: string; weatherShiftDirection?: string | null } };

    expect(messages[0].content).toContain(expectedSentence);
    expect(messages[0].content).toContain(expectedWeatherSentence);
    expect(payload.statisticalForecast.salesDirection).toBe(expectedSalesDirection);
    expect(payload.statisticalForecast.weatherShiftDirection).toBe(expectedWeatherShiftDirection);
  });

  it("instructs the model to describe each direction as one day's sales", () => {
    const messages = buildExplanationMessages({
      facilityName: "施設",
      sampleDays: 28,
      days: [
        { date: "2026-12-20", expectedYen: 100, lowYen: 80, highYen: 120, weatherShiftYen: 0 },
        { date: "2026-12-21", expectedYen: 200, lowYen: 180, highYen: 220, weatherShiftYen: null },
      ],
      jma: null,
      adjustment: { applied: false, reason: "理由", sampleDays: 0 },
    });

    expect(messages[0].content).toContain("翌週の1日の売上は【最初の日の額】円から【最後の日の額】円へ増加すると見込まれます。");
    expect(messages[0].content).toContain("翌週の1日の売上は【最初の日の額】円から【最後の日の額】円へ減少すると見込まれます。");
    expect(messages[0].content).toContain("翌週の1日の売上は、最初の日も最後の日も【額】円で、横ばいと見込まれます。");
  });

  it("passes the computed sales and weather directions to the model", () => {
    const messages = buildExplanationMessages({
      facilityName: "施設",
      sampleDays: 28,
      days: [
        { date: "2026-12-20", expectedYen: 100, lowYen: 80, highYen: 120, weatherShiftYen: 0 },
        { date: "2026-12-21", expectedYen: 200, lowYen: 180, highYen: 220, weatherShiftYen: null },
      ],
      jma: [{ date: "2026-12-20", weather: "雪", temperatureMaxCelsius: -1, temperatureMinCelsius: -6 }],
      adjustment: { applied: false, reason: "理由", sampleDays: 0 },
    });

    const payload = JSON.parse(messages[1].content) as { statisticalForecast: { salesDirection?: string; weatherShiftDirection?: string | null } };
    expect(payload.statisticalForecast.salesDirection).toBe("増加");
    expect(payload.statisticalForecast.weatherShiftDirection).toBeNull();
    expect(messages[0].content).toContain("salesDirection");
    expect(messages[0].content).toContain("横ばい");
    expect(messages[0].content).toContain("weatherShiftDirection");
  });

  it("keeps a realistic seven-day explanation input within the Workers AI budget", () => {
    const messages = buildExplanationMessages({
      facilityName: "施設",
      sampleDays: 28,
      days: [
        { date: "2026-12-23", expectedYen: 1300, lowYen: 1100, highYen: 1500, weatherShiftYen: -40 },
        { date: "2026-12-24", expectedYen: 1400, lowYen: 1200, highYen: 1600, weatherShiftYen: -20 },
        { date: "2026-12-25", expectedYen: 1500, lowYen: 1300, highYen: 1700, weatherShiftYen: null },
        { date: "2026-12-26", expectedYen: 1600, lowYen: 1400, highYen: 1800, weatherShiftYen: 10 },
        { date: "2026-12-27", expectedYen: 1550, lowYen: 1350, highYen: 1750, weatherShiftYen: 20 },
        { date: "2026-12-28", expectedYen: null, lowYen: null, highYen: null, weatherShiftYen: null },
        { date: "2026-12-29", expectedYen: 1450, lowYen: 1250, highYen: 1650, weatherShiftYen: null },
      ],
      jma: [
        { date: "2026-12-23", weather: "雪", temperatureMaxCelsius: 1, temperatureMinCelsius: -6 },
        { date: "2026-12-24", weather: "曇", temperatureMaxCelsius: 2, temperatureMinCelsius: -5 },
        { date: "2026-12-25", weather: "晴", temperatureMaxCelsius: 4, temperatureMinCelsius: -3 },
        { date: "2026-12-26", weather: "雨", temperatureMaxCelsius: 5, temperatureMinCelsius: 0 },
        { date: "2026-12-27", weather: "雪", temperatureMaxCelsius: 0, temperatureMinCelsius: -7 },
        { date: "2026-12-28", weather: "曇", temperatureMaxCelsius: 3, temperatureMinCelsius: -4 },
        { date: "2026-12-29", weather: "晴", temperatureMaxCelsius: 2, temperatureMinCelsius: -5 },
      ],
      adjustment: { applied: true, slopeYenPerCelsius: 100, meanObservedMaxCelsius: 0, sampleDays: 5 },
    });

    expect(isWithinWorkersAiInputBudget(messages)).toBe(true);
  });

  it("passes only the statistical forecast and the JMA forecast to the model", () => {
    const messages = buildExplanationMessages({
      facilityName: "北の森スキー場",
      sampleDays: 28,
      days: [{ date: "2026-12-20", expectedYen: 100, lowYen: 80, highYen: 120, weatherShiftYen: null }],
      jma: [{ date: "2026-12-20", weather: "雪", temperatureMaxCelsius: -1, temperatureMinCelsius: -6 }],
      adjustment: { applied: false, reason: "理由", sampleDays: 0 },
    });

    expect(messages.map((message) => message.role)).toEqual(["system", "user"]);
    const payload = JSON.parse(messages[1].content) as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(["facility", "jmaForecast", "statisticalForecast"]);
    expect(payload.statisticalForecast).toEqual({
      method: "同じ曜日の過去の売上の平均と80%の範囲",
      sampleDays: 28,
      days: [{ date: "2026-12-20", expectedYen: 100, lowYen: 80, highYen: 120, weatherShiftYen: null }],
      weatherAdjustment: { applied: false, reason: "理由", sampleDays: 0 },
      salesDirection: null,
      weatherShiftDirection: null,
    });
  });

  it("uses a US-company model", () => {
    expect(explanationModelId).toBe("@cf/meta/llama-3.3-70b-instruct-fp8-fast");
  });
});

describe("forecastDirection", () => {
  it.each([
    { name: "ignores missing forecasts and detects growth", expected: "増加", days: [{ expectedYen: null }, { expectedYen: 100 }, { expectedYen: 120 }] },
    { name: "detects decline", expected: "減少", days: [{ expectedYen: 120 }, { expectedYen: null }, { expectedYen: 100 }] },
    { name: "reports a flat forecast", expected: "横ばい", days: [{ expectedYen: 120 }, { expectedYen: 120 }] },
    { name: "returns null with fewer than two forecasts", expected: null, days: [{ expectedYen: 120 }, { expectedYen: null }] },
  ])("$name", ({ days, expected }) => {
    expect(forecastDirection(days as never)).toBe(expected);
  });
});
