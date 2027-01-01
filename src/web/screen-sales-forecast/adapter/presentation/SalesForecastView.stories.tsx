import type { Meta, StoryObj } from "@storybook/react-vite";
import { forecastSalesByDay, summarizeForecast } from "../../domain/forecast-sales-by-day";
import type { SalesForecastViewData } from "../../domain/sales-forecast";
import { SalesForecastView } from "./SalesForecastView";

const history = { days: [{ date: "2026-12-18", salesYen: 120000 }], source: "api" as const };
const forecast = forecastSalesByDay(history.days, 7);
const view: SalesForecastViewData & { areaName: string | null } = {
  history,
  forecast,
  summary: summarizeForecast(forecast),
  chartData: history.days.slice(-7).map((day) => ({ label: day.date.slice(5), actual: Math.round(day.salesYen / 10_000), forecast: null, range: null })),
  crowdedDays: forecast.days.filter((day) => day.weekdayFactor >= 1.2),
  factors: [
    { name: "曜日", detail: "土日の売上（直近4週の実績から算出）", effectPercent: 20 },
    { name: "祝日・連休", detail: "期間内の祝日と連休", effectPercent: 8 },
    { name: "天気予報", detail: "気象庁 長野県の予報（効果は未算出）", effectPercent: null },
    { name: "積雪", detail: "ゲレンデの積雪量（効果は未算出）", effectPercent: null },
  ],
  rangeLabel: "12/19〜12/25",
  boundaryLabel: "12/18",
  areaName: "長野県",
};

const meta = { title: "SalesForecast/SalesForecastView", component: SalesForecastView, args: { view } } satisfies Meta<typeof SalesForecastView>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { view: { status: "loading" } } };
export const Empty: Story = { args: { view: { status: "empty" } } };
export const Failed: Story = { args: { view: { status: "failed" } } };

const noPredictionView: SalesForecastViewData & { areaName: string | null } = {
  ...view,
  forecast: { ...forecast, days: [] },
  summary: null,
  chartData: [{ label: "12/18", actual: 12, forecast: null, range: null }],
  crowdedDays: [],
  factors: view.factors.map((factor) => factor.name === "曜日" ? { ...factor, effectPercent: null } : factor),
  rangeLabel: "12/23〜12/29",
  explanation: { kind: "insufficient_history", message: "登録が足りないため、説明はありません" },
};

export const NoPrediction: Story = { args: { view: noPredictionView } };

export const PartialPrediction: Story = {
  args: {
    view: {
      ...view,
      forecast: { ...forecast, days: forecast.days.slice(0, 3) },
      summary: { totalYen: 418000, lowerYen: 372000, upperYen: 464000 },
      rangeLabel: "12/19〜12/25",
    },
  },
};

export const AiUnavailable: Story = {
  args: {
    view: {
      ...noPredictionView,
      summary: { totalYen: 418000, lowerYen: 372000, upperYen: 464000 },
      forecast: { ...forecast, days: forecast.days.slice(0, 3) },
      explanation: { kind: "error", message: "AIから説明を取得できませんでした" },
    },
  },
};
