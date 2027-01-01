import type { Meta, StoryObj } from "@storybook/react-vite";
import publicForecast from "../../../../worker/public-data/area-visitor-forecast.json";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import { RevenueCheckSection } from "./RevenueCheckSection";

const fixture = { revenueCheck: publicForecast.revenueCheck } as AreaVisitorForecast;

const meta = { title: "AreaVisitorForecast/RevenueCheckSection",
  component: RevenueCheckSection,
  args: { data: fixture } } satisfies Meta<typeof RevenueCheckSection>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
