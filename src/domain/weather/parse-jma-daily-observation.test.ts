import { describe, expect, it } from "vitest";
import jmaDailyNaganoFixture from "./fixtures/jma-daily-nagano-2026-12.html?raw";
import { parseJmaDailyObservation } from "./parse-jma-daily-observation";

describe("parseJmaDailyObservation", () => {
  it("parses every numbered row from the JMA fixture", () => {
    const days = parseJmaDailyObservation(jmaDailyNaganoFixture, 2026, 12);
    expect(days).toHaveLength(31);
    expect(days[0]).toEqual({
      date: "2026-12-01",
      weather: "晴時々曇",
      temperatureMaxCelsius: 18.1,
      temperatureMinCelsius: -2,
      snowDepthCentimeters: null,
    });
    expect(days.find((day) => day.date === "2026-12-21")).toEqual({
      date: "2026-12-21",
      weather: null,
      temperatureMaxCelsius: 4.3,
      temperatureMinCelsius: -2.4,
      snowDepthCentimeters: 12,
    });
    expect(days.find((day) => day.date === "2026-12-22")).toEqual({
      date: "2026-12-22",
      weather: null,
      temperatureMaxCelsius: null,
      temperatureMinCelsius: null,
      snowDepthCentimeters: null,
    });
  });

  it.each([
    { name: "missing table", html: "<html><body></body></html>" },
    { name: "twenty cells", html: `<table id="tablefix1"><tr>${"<td>1</td>".repeat(20)}</tr></table>` },
    { name: "twenty-two cells", html: `<table id="tablefix1"><tr>${"<td>1</td>".repeat(22)}</tr></table>` },
  ])("throws for $name", ({ html }) => {
    expect(() => parseJmaDailyObservation(html, 2026, 12)).toThrow();
  });

  it("returns null for missing observation fields", () => {
    const html = `<table id="tablefix1"><tr>${["1", ...Array(18).fill("--"), "", ""].map((cell) => `<td>${cell}</td>`).join("")}</tr></table>`;
    expect(parseJmaDailyObservation(html, 2026, 12)).toEqual([
      {
        date: "2026-12-01",
        weather: null,
        temperatureMaxCelsius: null,
        temperatureMinCelsius: null,
        snowDepthCentimeters: null,
      },
    ]);
  });
});
