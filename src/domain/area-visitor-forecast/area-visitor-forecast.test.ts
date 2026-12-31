import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseAreaVisitorForecast } from "./area-visitor-forecast";

const areaVisitorForecast = JSON.parse(readFileSync("src/worker/public-data/area-visitor-forecast.json", "utf8")) as Record<string, unknown>;

describe("parseAreaVisitorForecast", () => {
  it("parses the committed public data, including complete accuracy rows", () => {
    const result = parseAreaVisitorForecast(areaVisitorForecast);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.area).toBe("hakuba_four_facilities");
      expect(result.value.forecast.months[0]).toEqual(expect.objectContaining({ month: expect.any(Number), actualThousand: null }));
      expect(result.value.accuracy).toEqual(expect.arrayContaining([expect.objectContaining({ method: "one_month_ahead_update" })]));
    }
  });

  it.each([
    ["missing history", { ...areaVisitorForecast, history: undefined }],
    ["wrong forecast type", { ...areaVisitorForecast, forecast: "none" }],
    ["non-array accuracy", { ...areaVisitorForecast, accuracy: {} }],
    ["wrong saved actual type", { ...areaVisitorForecast, savedForecasts: [{ ...(areaVisitorForecast.savedForecasts as object[])[0], actual: 10 }] }],
  ])("rejects %s", (_name, value) => {
    expect(parseAreaVisitorForecast(value)).toEqual(expect.objectContaining({ ok: false }));
  });
});
