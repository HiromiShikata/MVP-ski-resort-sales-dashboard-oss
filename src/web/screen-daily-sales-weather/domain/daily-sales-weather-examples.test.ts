import { describe, expect, it } from "vitest";
import { buildDailySalesWeatherExamples } from "./daily-sales-weather-examples";

describe("buildDailySalesWeatherExamples", () => {
  it("offers total, best date, and latest weather questions in order", () => {
    const row = (label: string, salesTenThousandYen: number | null, weather: string | null) => ({ key: label, label, startDate: label, endDate: label, salesTenThousandYen, weather, temperatureMaxCelsius: 1, temperatureMinCelsius: 0, snowDepthCentimeters: 2 });
    const rows = [row("12/29", 10, "晴"), row("12/30", 20, "曇")];
    expect(buildDailySalesWeatherExamples({ totalTenThousandYen: 30, dailyAverageTenThousandYen: 15, bestRow: rows[1] }, rows)).toEqual([
      "この期間の売上の合計はいくらですか", "売上がいちばん多いのはいつですか", "12/30の天気は何ですか",
    ]);
  });

  it("fills the fourth question only when an earlier value is unavailable", () => {
    const row = { key: "12/30", label: "12/30", startDate: "12/30", endDate: "12/30", salesTenThousandYen: null, weather: "晴", temperatureMaxCelsius: 1, temperatureMinCelsius: 0, snowDepthCentimeters: 2 };
    expect(buildDailySalesWeatherExamples({ totalTenThousandYen: null, dailyAverageTenThousandYen: 15, bestRow: null }, [row])).toEqual(["12/30の天気は何ですか", "1日あたりの平均の売上はいくらですか"]);
  });
});
