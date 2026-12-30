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
    examples.push(
      `「予測 ${forecast.season}」の${largestMonth.month}月の「予測」の「${largestMonth.meanThousand.toLocaleString("ja-JP")}」について教えて`,
    );
  }

  const total = forecast.months.find((month) => month.month === "total");
  if (total !== undefined) {
    examples.push(
      `「予測 ${forecast.season}」の合計の「予測」の「${total.meanThousand.toLocaleString("ja-JP")}」について教えて`,
    );
  }

  const smallestMonth = monthlyForecasts.reduce(
    (smallest, month) =>
      smallest === undefined || month.meanThousand < smallest.meanThousand
        ? month
        : smallest,
    monthlyForecasts[0],
  );
  if (
    smallestMonth !== undefined &&
    largestMonth !== undefined &&
    (monthlyForecasts.length === 1 ||
      smallestMonth.meanThousand !== largestMonth.meanThousand)
  ) {
    examples.push(
      `「予測 ${forecast.season}」の${smallestMonth.month}月の「予測」の「${smallestMonth.meanThousand.toLocaleString("ja-JP")}」について教えて`,
    );
  }
  return examples;
}
