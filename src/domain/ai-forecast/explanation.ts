import type { AdjustedForecastDay, WeatherAdjustment } from "./weather-adjustment";

/** Meta Llama instruct model on Cloudflare Workers AI (a US company's model). */
export const explanationModelId = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

export type ExplanationMessage = { role: "system" | "user"; content: string };

export type JmaForecastSummary = { date: string; weather: string; temperatureMaxCelsius: number | null; temperatureMinCelsius: number | null };

/**
 * The explanation may use only the statistical output and the JMA forecast it is given. It must not invent figures
 * or factors that are not in the input.
 */
export function buildExplanationMessages(input: {
  facilityName: string;
  sampleDays: number;
  days: AdjustedForecastDay[];
  jma: JmaForecastSummary[] | null;
  adjustment: WeatherAdjustment;
}): ExplanationMessage[] {
  const system =
    "あなたは売上分析の説明役です。与えられた統計の結果と気象庁の予報だけを根拠に、翌週の売上予測の要因を日本語の業務文で3文以内に説明します。与えられていない数値や要因を作ってはいけません。確かな因果は断定せず、「〜と見込まれます」の形で書きます。";
  const user = JSON.stringify({
    facility: input.facilityName,
    statisticalForecast: {
      method: "同じ曜日の過去の売上の平均と80%の範囲",
      sampleDays: input.sampleDays,
      days: input.days,
      weatherAdjustment: input.adjustment,
    },
    jmaForecast: input.jma,
  });
  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}
