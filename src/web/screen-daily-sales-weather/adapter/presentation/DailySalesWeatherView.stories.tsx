import type { Meta, StoryObj } from "@storybook/react-vite";
import { aggregateWeeklyRows, buildDailyRows, summarizeSales } from "../../domain/sales-weather-rows";
import { DailySalesWeatherView } from "./DailySalesWeatherView";
import { jmaDailyNaganoFixture } from "../../../../domain/weather/fixtures/jma-daily-nagano-2026-12";
import { parseJmaDailyObservation } from "../../../../domain/weather/parse-jma-daily-observation";

const weatherDays = parseJmaDailyObservation(jmaDailyNaganoFixture, 2026, 12, "local").map((day) => ({ ...day, kind: "observed" as const }));
const dailyRows = buildDailyRows({ facilityId: "facility-a", periodDays: 7, endDate: "2026-12-21", weatherDays, registeredSales: [] });
const thirtyDayRows = buildDailyRows({ facilityId: "facility-b", periodDays: 30, endDate: "2026-12-21", weatherDays, registeredSales: [] });

const meta = {
  title: "DailySalesWeather/DailySalesWeatherView",
  component: DailySalesWeatherView,
  args: {
    facilityName: "八ヶ岳スキー場",
    periodDays: 7,
    granularity: "daily",
    onGranularityChange: () => undefined,
    weatherSourceLabel: "天気：気象庁 長野（過去は観測値、今日は予報）",
    dailyRows,
    chartRows: dailyRows,
    summary: summarizeSales(dailyRows),
  },
} satisfies Meta<typeof DailySalesWeatherView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Weekly: Story = { args: { granularity: "weekly", periodDays: 30, dailyRows: thirtyDayRows, chartRows: aggregateWeeklyRows(thirtyDayRows), summary: summarizeSales(thirtyDayRows) } };

export const LoadingWeather: Story = { args: { weatherSourceLabel: "天気を取得中" } };
