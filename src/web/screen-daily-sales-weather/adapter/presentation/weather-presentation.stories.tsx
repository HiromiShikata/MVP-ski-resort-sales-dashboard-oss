import type { Meta, StoryObj } from "@storybook/react-vite";
import { WeatherIcon } from "./weather-presentation";

const meta = {
  title: "DailySalesWeather/WeatherPresentation",
  component: WeatherIcon,
  args: { weather: "雪時々曇", size: 28 },
} satisfies Meta<typeof WeatherIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SnowyObservation: Story = {};
