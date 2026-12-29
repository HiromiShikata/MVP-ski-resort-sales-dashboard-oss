import { describe, expect, it } from "vitest";
import { findJmaForecastArea, isJmaForecastAreaCode, jmaDailyObservationUrl, jmaForecastUrl } from "./facility-weather-area";

describe("JMA forecast areas", () => {
  it.each([
    { code: "200000", name: "長野県", forecastCode: "200000", forecastName: "長野県", precNo: "48", blockNo: "47610", stationName: "長野", pageKind: "local", dailyPage: "daily_s1" },
    { code: "hakuba", name: "白馬エリア", forecastCode: "200000", forecastName: "長野県", precNo: "48", blockNo: "0396", stationName: "白馬", pageKind: "amedas", dailyPage: "daily_a1" },
    { code: "150000", name: "新潟県", forecastCode: "150000", forecastName: "新潟県", precNo: "54", blockNo: "47604", stationName: "新潟", pageKind: "local", dailyPage: "daily_s1" },
    { code: "070000", name: "福島県", forecastCode: "070000", forecastName: "福島県", precNo: "36", blockNo: "47595", stationName: "福島", pageKind: "local", dailyPage: "daily_s1" },
    { code: "016000", name: "北海道石狩", forecastCode: "016000", forecastName: "北海道石狩", precNo: "14", blockNo: "47412", stationName: "札幌", pageKind: "local", dailyPage: "daily_s1" },
  ])("maps area $code to its forecast area and observation station", ({ code, name, forecastCode, forecastName, precNo, blockNo, stationName, pageKind, dailyPage }) => {
    const area = findJmaForecastArea(code);
    expect(area).toEqual({
      code,
      name,
      forecastCode,
      forecastName,
      observationStation: { precNo, blockNo, name: stationName, pageKind },
    });
    expect(isJmaForecastAreaCode(code)).toBe(true);
    expect(jmaForecastUrl(area!)).toBe(`https://www.jma.go.jp/bosai/forecast/data/forecast/${forecastCode}.json`);
    expect(jmaDailyObservationUrl(area!.observationStation, 2026, 12)).toBe(
      `https://www.data.jma.go.jp/stats/etrn/view/${dailyPage}.php?prec_no=${precNo}&block_no=${blockNo}&year=2026&month=12&day=1&view=p1`,
    );
  });

  it("names the Hakuba forecast area 長野県 and its observation station 白馬", () => {
    const area = findJmaForecastArea("hakuba");
    expect(area?.forecastName).toBe("長野県");
    expect(area?.observationStation.name).toBe("白馬");
  });

  it.each([
    { code: "999999", expected: null },
    { code: "", expected: null },
  ])("returns no area for the unknown code $code", ({ code, expected }) => {
    expect(findJmaForecastArea(code)).toBe(expected);
    expect(isJmaForecastAreaCode(code)).toBe(false);
  });
});
