import { describe, expect, it } from "vitest";
import { buildExplanationMessages, explanationModelId } from "./explanation";

describe("buildExplanationMessages", () => {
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
    });
  });

  it("uses a US-company model", () => {
    expect(explanationModelId).toBe("@cf/meta/llama-3.3-70b-instruct-fp8-fast");
  });
});
