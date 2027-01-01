import type { AdjustedForecastDay, WeatherAdjustment } from "./weather-adjustment";

/** Meta Llama instruct model on Cloudflare Workers AI (a US company's model). */
export const explanationModelId = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

export type ExplanationMessage = { role: "system" | "user"; content: string };

export type JmaForecastSummary = { date: string; weather: string; temperatureMaxCelsius: number | null; temperatureMinCelsius: number | null };

export function forecastDirection(days: readonly Pick<AdjustedForecastDay, "expectedYen">[]): "増加" | "減少" | "横ばい" | null {
  const forecasts = days.filter((day) => day.expectedYen !== null);
  if (forecasts.length < 2) return null;
  const first = forecasts[0].expectedYen as number;
  const last = forecasts[forecasts.length - 1].expectedYen as number;
  return first < last ? "増加" : first > last ? "減少" : "横ばい";
}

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
  const salesDirection = forecastDirection(input.days);
  const firstForecast = input.days.find((day) => day.expectedYen !== null);
  const weatherShiftDirection = firstForecast?.weatherShiftYen === undefined || firstForecast?.weatherShiftYen === null || firstForecast.weatherShiftYen === 0 ? null : firstForecast.weatherShiftYen > 0 ? "増加" : "減少";
  const system = `あなたは売上分析の説明役です。与えられた統計の結果と気象庁の予報だけを根拠に、翌週の売上予測の要因を日本語の業務文で説明します。
書き方の規則は次のとおりです。
- 3文だけを書き、各文を句点で終えます。改行、見出し、箇条書き、前置きは書きません。各文は80字以内にします。
- 金額は入力にある値だけを使い、「○○円」の形で書きます。差額、減少率、合計、平均を計算して書いてはいけません。日ごとの金額を並べず、expectedYen に値がある日のうち最初の日と最後の日の金額だけを書きます。
- 売上の向きは入力された salesDirection をそのまま使います。増加の場合は「翌週の1日の売上は【最初の日の額】円から【最後の日の額】円へ増加すると見込まれます。」、減少の場合は「翌週の1日の売上は【最初の日の額】円から【最後の日の額】円へ減少すると見込まれます。」、横ばいの場合は「翌週の1日の売上は、最初の日も最後の日も【額】円で、横ばいと見込まれます。」と書きます。salesDirection が null のときは増減を書きません。expectedYen がある日が1日だけの場合は、従来どおりその日付と金額だけを書きます。
- 気象による補正は入力された weatherShiftDirection を使います。増加または減少の場合は絶対値とその方向を書き、null の場合は正確に「気象による補正は0円です。」と書きます。
- weatherAdjustment.applied が false のときは、気象による補正を行っていないと書き、気象が売上の金額に影響したとは書きません。
- expectedYen が null の日は、予測がないと書き、金額を推定してはいけません。
- 入力にない原因（イベント、祝日、キャンペーン、天候以外の要因など）を書いてはいけません。
- 確かな因果は断定せず、「〜と見込まれます」の形で書きます。
- ツールは使用せず、入力された統計結果と気象庁の予報だけで説明します。

出力の文型を固定します。
- 最初と最後の expectedYen がどちらもある場合、salesDirection が増加なら1文目は「翌週の1日の売上は【最初の日の額】円から【最後の日の額】円へ増加すると見込まれます。」、減少なら「翌週の1日の売上は【最初の日の額】円から【最後の日の額】円へ減少すると見込まれます。」、横ばいなら1文目は「翌週の1日の売上は、最初の日も最後の日も【額】円で、横ばいと見込まれます。」、null なら増減を含めずに書きます。
- expectedYen がある日が1日だけの場合、1文目は「【その日付】の売上は【その日の額】円と見込まれます。」の形にします。
- 2文目は、weatherAdjustment.applied が true なら最初の予測日の weatherShiftYen に基づき、増加の場合は「気象による補正は【絶対値】円の増加です。」、減少の場合は「気象による補正は【絶対値】円の減少です。」、null の場合は正確に「気象による補正は0円です。」とします。false なら正確に「気象による補正は行っていません。」とします。
- 3文目は expectedYen が null の日があれば「【日付】は予測がありません。」と書き、1日だけ予測がある場合は「ほかの日は予測がありません。」とします。nullの日がなければ「予測は同じ曜日の過去の売上平均に基づきます。」とします。
- 文型の説明や角括弧を出力せず、指定した形の自然な日本語だけを書きます。

最終チェック：必ず1行だけで出力し、改行を一切入れません。句点「。」は3個だけです。weatherShiftYen が null でも expectedYen が数値なら、その日は予測ありです。予測なしと言えるのは expectedYen が null の日だけです。expectedYen が null の日がない場合、3文目は必ず「予測は同じ曜日の過去の売上平均に基づきます。」とし、特定の日に予測がないとは書きません。出力前に3文・句点3個・改行なしを確認し、条件に合わなければ書き直します。`;
  const user = JSON.stringify({
    facility: input.facilityName,
    statisticalForecast: {
      method: "同じ曜日の過去の売上の平均と80%の範囲",
      sampleDays: input.sampleDays,
      days: input.days,
      weatherAdjustment: input.adjustment,
      salesDirection,
      weatherShiftDirection,
    },
    jmaForecast: input.jma,
  });
  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}
