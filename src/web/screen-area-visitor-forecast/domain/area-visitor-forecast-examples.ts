import type { AreaVisitorForecast } from "../../../domain/area-visitor-forecast/area-visitor-forecast";

export function buildAreaVisitorForecastExamples(
  forecast: AreaVisitorForecast["forecast"],
): readonly string[] {
  const monthlyForecasts = forecast.months.filter(
    (month): month is typeof month & { month: number } =>
      typeof month.month === "number",
  );
  const examples: string[] = [];
  const largestMonth = monthlyForecasts.reduce(
    (largest, month) =>
      largest === undefined || month.meanThousand > largest.meanThousand
        ? month
        : largest,
    monthlyForecasts[0],
  );
  if (largestMonth !== undefined) {
    examples.push("来場者がいちばん多いと予測しているのは何月ですか");
  }

  const total = forecast.months.find((month) => month.month === "total");
  if (total !== undefined) {
    examples.push("今シーズンの合計の予測は何人ですか");
  }

  if (monthlyForecasts.some((month) => month.month === 12)) examples.push("12月の予測は何人ですか");
  return examples;
}
