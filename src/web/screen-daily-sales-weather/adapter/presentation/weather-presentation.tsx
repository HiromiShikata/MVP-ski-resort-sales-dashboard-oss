import { Cloud, CloudRain, CloudSnow, CloudSun, Sun, type LucideIcon } from "lucide-react";
import { leadingWeatherTerm } from "../../domain/sales-weather-rows";

export type WeatherCategory = "sunny" | "cloudy" | "snowy" | "rainy" | "other";

const weatherCategoryLabels: Record<WeatherCategory, string> = {
  sunny: "晴",
  cloudy: "曇",
  snowy: "雪",
  rainy: "雨",
  other: "",
};

const weatherCategoryIcons: Record<WeatherCategory, LucideIcon> = {
  sunny: Sun,
  cloudy: Cloud,
  snowy: CloudSnow,
  rainy: CloudRain,
  other: CloudSun,
};

export function categorizeWeather(weather: string): WeatherCategory {
  const categoryByLeadingTerm: Record<string, WeatherCategory> = {
    雪: "snowy",
    雨: "rainy",
    曇: "cloudy",
    晴: "sunny",
  };
  const category = categoryByLeadingTerm[leadingWeatherTerm(weather)];
  if (category !== undefined) return category;
  return "other";
}

export function weatherLabel(weather: string | null): string {
  if (weather === null) return "—";
  return weatherCategoryLabels[categorizeWeather(weather)] || weather;
}

export function WeatherIcon({ weather, size = 18, x, y }: { weather: string | null; size?: number; x?: number; y?: number }) {
  if (weather === null) return null;
  const category = categorizeWeather(weather);
  const Icon = weatherCategoryIcons[category];
  const color = category === "sunny" ? "#D9A441" : "#2F5E9E";
  return <Icon aria-hidden="true" size={size} color={color} x={x} y={y} />;
}

export function formatTemperature(value: number | null): string {
  return value === null ? "—" : `${value}°`;
}
