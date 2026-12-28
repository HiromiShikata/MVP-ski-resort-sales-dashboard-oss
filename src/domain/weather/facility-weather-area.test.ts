import { describe, expect, it } from "vitest";
import { findJmaForecastArea, isJmaForecastAreaCode, jmaDailyObservationUrl, jmaForecastUrl } from "./facility-weather-area";

describe("JMA forecast areas", () => {
  it.each([
    { code: "200000", name: "長野県", precNo: "48", blockNo: "47610", stationName: "長野" },
    { code: "150000", name: "新潟県", precNo: "54", blockNo: "47604", stationName: "新潟" },
    { code: "070000", name: "福島県", precNo: "36", blockNo: "47595", stationName: "福島" },
    { code: "016000", name: "北海道石狩", precNo: "14", blockNo: "47412", stationName: "札幌" },
  ])("maps forecast area $code to its name and observation station", ({ code, name, precNo, blockNo, stationName }) => {
    const area = findJmaForecastArea(code);
    expect(area).toEqual({ code, name, observationStation: { precNo, blockNo, name: stationName } });
    expect(isJmaForecastAreaCode(code)).toBe(true);
    expect(jmaForecastUrl(area!)).toBe(`https://www.jma.go.jp/bosai/forecast/data/forecast/${code}.json`);
    expect(jmaDailyObservationUrl(area!.observationStation, 2026, 12)).toBe(
      `https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?prec_no=${precNo}&block_no=${blockNo}&year=2026&month=12&day=1&view=p1`,
    );
  });

  it.each([
    { code: "999999", expected: null },
    { code: "", expected: null },
  ])("returns no area for the unknown code $code", ({ code, expected }) => {
    expect(findJmaForecastArea(code)).toBe(expected);
    expect(isJmaForecastAreaCode(code)).toBe(false);
  });
});
