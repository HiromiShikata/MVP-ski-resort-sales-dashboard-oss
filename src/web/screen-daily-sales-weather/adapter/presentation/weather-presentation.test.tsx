import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  buildDailyRows,
  aggregateWeeklyRows,
  summarizeSales,
  type WeatherDay,
} from "../../domain/sales-weather-rows";
import { DailySalesWeatherView } from "./DailySalesWeatherView";
import { categorizeWeather, weatherLabel } from "./weather-presentation";

describe("categorizeWeather", () => {
  it("takes the category from the leading weather term of the Japan Meteorological Agency sentence", () => {
    const cases = [
      { weather: "晴時々曇", expected: "sunny" },
      { weather: "曇一時霧", expected: "cloudy" },
      { weather: "曇時々晴一時雨、みぞれを伴う", expected: "cloudy" },
      { weather: "雨一時みぞれ", expected: "rainy" },
      { weather: "曇時々雪後晴", expected: "cloudy" },
      { weather: "曇一時雪後晴", expected: "cloudy" },
      { weather: "雪時々曇", expected: "snowy" },
      { weather: "晴れ", expected: "sunny" },
      { weather: "霧雨", expected: "rainy" },
      { weather: "薄曇", expected: "cloudy" },
    ];
    for (const { weather, expected } of cases) {
      expect(categorizeWeather(weather), weather).toBe(expected);
    }
  });
});

describe("weatherLabel", () => {
  it("shows the leading weather term, and a dash for no observation", () => {
    const cases = [
      { weather: "晴時々曇", expected: "晴" },
      { weather: "曇時々雪後晴", expected: "曇" },
      { weather: null, expected: "—" },
    ];
    for (const { weather, expected } of cases) {
      expect(weatherLabel(weather), String(weather)).toBe(expected);
    }
  });
});

describe("DailySalesWeatherView weather text", () => {
  it("shows the full Japan Meteorological Agency sentence for each day", () => {
    const weatherDays: WeatherDay[] = [
      {
        date: "2026-12-24",
        kind: "observed",
        weather: "曇時々晴一時雨、みぞれを伴う",
        temperatureMaxCelsius: 3,
        temperatureMinCelsius: -1,
        snowDepthCentimeters: 10,
      },
    ];
    const rows = buildDailyRows({
      facilityId: "facility-1",
      periodDays: 1,
      endDate: "2026-12-24",
      weatherDays,
      registeredSales: [],
    });
    const html = renderToStaticMarkup(
      <DailySalesWeatherView
        facilityName="白馬エリア"
        periodDays={1}
        granularity="daily"
        onGranularityChange={() => undefined}
        weatherSourceLabel="天気：気象庁"
        dailyRows={rows}
        chartRows={rows}
        summary={summarizeSales(rows)}
      />,
    );
    expect(html).toContain("曇時々晴一時雨、みぞれを伴う");
  });
});

const renderWeeklyWeather = (weatherDays: WeatherDay[]) => {
  const dailyRows = buildDailyRows({
    facilityId: "facility-1",
    periodDays: weatherDays.length,
    endDate: weatherDays.at(-1)?.date ?? "2026-12-29",
    weatherDays,
    registeredSales: [],
  });
  return renderToStaticMarkup(
    <DailySalesWeatherView
      facilityName="白馬エリア"
      periodDays={dailyRows.length}
      granularity="weekly"
      onGranularityChange={() => undefined}
      weatherSourceLabel="天気：気象庁"
      dailyRows={dailyRows}
      chartRows={aggregateWeeklyRows(dailyRows)}
      summary={summarizeSales(dailyRows)}
    />,
  );
};

const weatherDay = (date: string, weather: string | null): WeatherDay => ({
  date,
  kind: "observed",
  weather,
  temperatureMaxCelsius: 3,
  temperatureMinCelsius: -1,
  snowDepthCentimeters: 10,
});

const weeklyWeatherListItem = (html: string, rangeLabel: string): string => {
  const item = html.match(new RegExp(`<li[^>]*>.*?${rangeLabel}.*?</li>`));
  return item?.[0] ?? "";
};

describe("DailySalesWeatherView weekly weather text", () => {
  it("shows the most common leading term for a Nagano week and lists daily sentences separately", () => {
    const html = renderWeeklyWeather([
      weatherDay("2026-12-23", "曇一時霧"),
      weatherDay("2026-12-24", "曇後晴"),
      weatherDay("2026-12-25", "雨時々雪"),
      weatherDay("2026-12-26", "曇時々晴"),
      weatherDay("2026-12-27", "曇一時雨"),
    ]);
    const weeklyItem = weeklyWeatherListItem(html, "12/23〜12/27");

    expect(weeklyItem).toContain("曇");
    expect(weeklyItem).toContain("最多");
    for (const sentence of ["曇一時霧", "曇後晴", "雨時々雪", "曇時々晴", "曇一時雨"]) {
      expect(weeklyItem).not.toContain(sentence);
    }
    expect(html).toMatch(/<li[^>]*>.*?12\/25.*?雨時々雪.*?<\/li>/);
  });

  it("chooses the most common leading term when daily sentences differ", () => {
    const html = renderWeeklyWeather([
      weatherDay("2026-12-23", "曇一時霧"),
      weatherDay("2026-12-24", "晴後曇"),
      weatherDay("2026-12-25", "晴一時雨"),
      weatherDay("2026-12-26", "雨後晴"),
      weatherDay("2026-12-27", "晴時々曇"),
      weatherDay("2026-12-28", null),
      weatherDay("2026-12-29", "曇一時雨"),
    ]);
    const weeklyItem = weeklyWeatherListItem(html, "12/23〜12/29");

    expect(weeklyItem).toContain("晴");
    expect(weeklyItem).toContain("最多");
  });

  it.each([
    {
      name: "雨 wins when 雨 appears first",
      expected: "雨",
      weather: ["雨一時雪", "曇後晴", "雨時々曇", "曇一時霧", "雨後晴", "曇時々雨", "晴一時曇"],
    },
    {
      name: "曇 wins when 曇 appears first",
      expected: "曇",
      weather: ["曇一時霧", "雨後晴", "曇後晴", "雨時々曇", "曇一時雨", "雨一時雪", "晴時々曇"],
    },
  ])("uses the first day to break a weekly tie: $name", ({ expected, weather }) => {
    const html = renderWeeklyWeather(
      weather.map((value, index) => weatherDay(`2026-12-${String(index + 23).padStart(2, "0")}`, value)),
    );
    const weeklyItem = weeklyWeatherListItem(html, "12/23〜12/29");

    expect(weeklyItem).toContain(expected);
    expect(weeklyItem).toContain("最多");
  });

  it("shows the no-observation dash and no weekly-most marker for an all-null week", () => {
    const html = renderWeeklyWeather([
      weatherDay("2026-12-23", null),
      weatherDay("2026-12-24", null),
      weatherDay("2026-12-25", null),
      weatherDay("2026-12-26", null),
      weatherDay("2026-12-27", null),
      weatherDay("2026-12-28", null),
      weatherDay("2026-12-29", null),
    ]);
    const weeklyItem = weeklyWeatherListItem(html, "12/23〜12/29");

    expect(weeklyItem).toContain("—");
    expect(weeklyItem).not.toContain("最多");
  });
});
