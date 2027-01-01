import type { Meta, StoryObj } from "@storybook/react-vite";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import { AccuracySection } from "./AccuracySection";
const fixture = { accuracy: [{ method: "visitors_only",
      month: 12,
      meanAbsoluteErrorPercentRecent4: 8.2,
      meanErrorPercentRecent4: 1.1,
      meanAbsoluteErrorPercentAll: 9.4,
      seasonCountAll: 9 }],
  backtestTotals: [{ method: "visitors_only",
      season: "2025-26",
      predictedThousand: 770,
      actualThousand: 760,
      errorPercent: 1.3 }] } as AreaVisitorForecast;
const meta = { title: "AreaVisitorForecast/AccuracySection",
  component: AccuracySection,
  args: { data: fixture } } satisfies Meta<typeof AccuracySection>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
