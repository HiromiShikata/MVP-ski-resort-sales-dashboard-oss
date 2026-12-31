import type { Meta, StoryObj } from "@storybook/react-vite";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import { SavedForecastsSection } from "./SavedForecastsSection";
const fixture = { savedForecasts: [{ key: "hakuba_december",
      area: "白馬エリア 4施設合計",
      period: "2026-12",
      unit: "thousand_visitors_per_month",
      forecast: 158.6,
      savedAt: "2026-12-28T17:06:00Z",
      actual: null }] } as AreaVisitorForecast;
const meta = { title: "AreaVisitorForecast/SavedForecastsSection",
  component: SavedForecastsSection,
  args: { data: fixture } } satisfies Meta<typeof SavedForecastsSection>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
