import { describe, expect, it } from "vitest";
import { buildHakubaSnowTourismExamples } from "./hakuba-snow-tourism-examples";

describe("buildHakubaSnowTourismExamples", () => {
  it("asks about the three visible season values", () => {
    expect(buildHakubaSnowTourismExamples({ season: "2025-26", meanTemperatureCelsius: { value: 1.2, symbol: null }, totalSnowfallCentimeters: { value: 120, symbol: null }, maxSnowDepthCentimeters: { value: 80, symbol: null } } as never)).toEqual([
      "2025-26シーズンの平均気温は何度ですか", "2025-26シーズンの降雪の合計は何cmですか", "2025-26シーズンの最深積雪は何cmですか",
    ]);
  });

  it("omits null and em-dash values", () => {
    expect(buildHakubaSnowTourismExamples(undefined)).toEqual([]);
    expect(buildHakubaSnowTourismExamples({ season: "2025-26", meanTemperatureCelsius: { value: null, symbol: null }, totalSnowfallCentimeters: { value: null, symbol: null }, maxSnowDepthCentimeters: { value: null, symbol: null } } as never)).toEqual([]);
  });
});
