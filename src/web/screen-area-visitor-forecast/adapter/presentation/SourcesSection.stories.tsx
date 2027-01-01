import type { Meta, StoryObj } from "@storybook/react-vite";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import { SourcesSection } from "./SourcesSection";
import publicForecast from "../../../../worker/public-data/area-visitor-forecast.json";
const fixture = { area: "白馬エリア 4施設合計",
  unit: "thousand_visitors",
  history: [{ season: "2016-17",
      months: [],
      totalThousand: 0 },
    { season: "2025-26",
      months: [],
      totalThousand: 0 }],
  forecast: { season: "2026-27",
    createdAt: "2026-12-28T00:00:00Z",
    method: "visitors_only",
    months: [] },
  accuracy: [],
  backtestTotals: [],
  revenueCheck: publicForecast.revenueCheck,
  savedForecasts: [] } satisfies AreaVisitorForecast;
const meta = { title: "AreaVisitorForecast/SourcesSection",
  component: SourcesSection,
  args: { data: fixture } } satisfies Meta<typeof SourcesSection>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
