import type { Meta, StoryObj } from "@storybook/react-vite";
import { WeatherIcon } from "./weather-presentation";

const meta = {
  title: "DailySalesWeather/WeatherIcon",
  component: WeatherIcon,
  args: { weather: "雪", size: 28 },
} satisfies Meta<typeof WeatherIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Snow: Story = {};
export const Sunny: Story = { args: { weather: "晴" } };
export const Missing: Story = { args: { weather: null } };
