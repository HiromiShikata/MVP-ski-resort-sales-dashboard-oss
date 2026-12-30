import { describe, expect, it } from "vitest";
import { buildExplanationMessages, explanationModelId } from "./explanation";
import { isWithinWorkersAiInputBudget } from "../workers-ai/input-budget";

describe("buildExplanationMessages", () => {
  it("uses the required forecast explanation system prompt exactly", () => {
    const messages = buildExplanationMessages({
      facilityName: "施設",
      sampleDays: 28,
      days: [{ date: "2026-12-20", expectedYen: 100, lowYen: 80, highYen: 120, weatherShiftYen: null }],
      jma: [{ date: "2026-12-20", weather: "雪", temperatureMaxCelsius: -1, temperatureMinCelsius: -6 }],
      adjustment: { applied: false, reason: "理由", sampleDays: 0 },
    });

    expect(messages[0]).toEqual({
      role: "system",
      content: "あなたは売上分析の説明役です。与えられた統計の結果と気象庁の予報だけを根拠に、翌週の売上予測の要因を日本語の業務文で説明します。\n書き方の規則は次のとおりです。\n- 3文だけを書き、各文を句点で終えます。改行、見出し、箇条書き、前置きは書きません。各文は80字以内にします。\n- 金額は入力にある値だけを使い、「○○円」の形で書きます。差額、減少率、合計、平均を計算して書いてはいけません。日ごとの金額を並べず、expectedYen に値がある日のうち最初の日と最後の日の金額だけを書きます。\n- 売上の向きは、その最初の日と最後の日を比べて、増えるか減るかを書きます。\n- 気象による補正は、expectedYen に値がある日のうち最初の日の weatherShiftYen だけを使います。weatherShiftYen が負のときは「気象による補正は○円の減少です。」、正のときは「気象による補正は○円の増加です。」と書きます。○には weatherShiftYen の絶対値を円の数字で書きます。例：「気象による補正は747円の減少です。」\n- weatherAdjustment.applied が false のときは、気象による補正を行っていないと書き、気象が売上の金額に影響したとは書きません。\n- expectedYen が null の日は、予測がないと書き、金額を推定してはいけません。\n- 入力にない原因（イベント、祝日、キャンペーン、天候以外の要因など）を書いてはいけません。\n- 確かな因果は断定せず、「〜と見込まれます」の形で書きます。\n- ツールは使用せず、入力された統計結果と気象庁の予報だけで説明します。\n\n出力の文型を固定します。\n- 最初と最後の expectedYen がどちらもある場合、1文目は「翌週の売上は【最初の日の額】円から【最後の日の額】円へ増加（または減少）すると見込まれます。」の形にします。\n- expectedYen がある日が1日だけの場合、1文目は「【その日付】の売上は【その日の額】円と見込まれます。」の形にします。\n- 2文目は、weatherAdjustment.applied が true なら最初の予測日の weatherShiftYen に基づき「気象による補正は【絶対値】円の増加（または減少）です。」、false なら正確に「気象による補正は行っていません。」とします。\n- 3文目は expectedYen が null の日があれば「【日付】は予測がありません。」と書き、1日だけ予測がある場合は「ほかの日は予測がありません。」とします。nullの日がなければ「予測は同じ曜日の過去の売上平均に基づきます。」とします。\n- 文型の説明や角括弧を出力せず、指定した形の自然な日本語だけを書きます。\n\n最終チェック：必ず1行だけで出力し、改行を一切入れません。句点「。」は3個だけです。weatherShiftYen が null でも expectedYen が数値なら、その日は予測ありです。予測なしと言えるのは expectedYen が null の日だけです。expectedYen が null の日がない場合、3文目は必ず「予測は同じ曜日の過去の売上平均に基づきます。」とし、特定の日に予測がないとは書きません。出力前に3文・句点3個・改行なしを確認し、条件に合わなければ書き直します。",
    });
  });

  it("keeps a realistic seven-day explanation input within the Workers AI budget", () => {
    const messages = buildExplanationMessages({
      facilityName: "施設",
      sampleDays: 28,
      days: [
        { date: "2026-12-23", expectedYen: 1300, lowYen: 1100, highYen: 1500, weatherShiftYen: -40 },
        { date: "2026-12-24", expectedYen: 1400, lowYen: 1200, highYen: 1600, weatherShiftYen: -20 },
        { date: "2026-12-25", expectedYen: 1500, lowYen: 1300, highYen: 1700, weatherShiftYen: null },
        { date: "2026-12-26", expectedYen: 1600, lowYen: 1400, highYen: 1800, weatherShiftYen: 10 },
        { date: "2026-12-27", expectedYen: 1550, lowYen: 1350, highYen: 1750, weatherShiftYen: 20 },
        { date: "2026-12-28", expectedYen: null, lowYen: null, highYen: null, weatherShiftYen: null },
        { date: "2026-12-29", expectedYen: 1450, lowYen: 1250, highYen: 1650, weatherShiftYen: null },
      ],
      jma: [
        { date: "2026-12-23", weather: "雪", temperatureMaxCelsius: 1, temperatureMinCelsius: -6 },
        { date: "2026-12-24", weather: "曇", temperatureMaxCelsius: 2, temperatureMinCelsius: -5 },
        { date: "2026-12-25", weather: "晴", temperatureMaxCelsius: 4, temperatureMinCelsius: -3 },
        { date: "2026-12-26", weather: "雨", temperatureMaxCelsius: 5, temperatureMinCelsius: 0 },
        { date: "2026-12-27", weather: "雪", temperatureMaxCelsius: 0, temperatureMinCelsius: -7 },
        { date: "2026-12-28", weather: "曇", temperatureMaxCelsius: 3, temperatureMinCelsius: -4 },
        { date: "2026-12-29", weather: "晴", temperatureMaxCelsius: 2, temperatureMinCelsius: -5 },
      ],
      adjustment: { applied: true, slopeYenPerCelsius: 100, meanObservedMaxCelsius: 0, sampleDays: 5 },
    });

    expect(isWithinWorkersAiInputBudget(messages)).toBe(true);
  });

  it("passes only the statistical forecast and the JMA forecast to the model", () => {
    const messages = buildExplanationMessages({
      facilityName: "北の森スキー場",
      sampleDays: 28,
      days: [{ date: "2026-12-20", expectedYen: 100, lowYen: 80, highYen: 120, weatherShiftYen: null }],
      jma: [{ date: "2026-12-20", weather: "雪", temperatureMaxCelsius: -1, temperatureMinCelsius: -6 }],
      adjustment: { applied: false, reason: "理由", sampleDays: 0 },
    });

    expect(messages.map((message) => message.role)).toEqual(["system", "user"]);
    const payload = JSON.parse(messages[1].content) as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(["facility", "jmaForecast", "statisticalForecast"]);
    expect(payload.statisticalForecast).toEqual({
      method: "同じ曜日の過去の売上の平均と80%の範囲",
      sampleDays: 28,
      days: [{ date: "2026-12-20", expectedYen: 100, lowYen: 80, highYen: 120, weatherShiftYen: null }],
      weatherAdjustment: { applied: false, reason: "理由", sampleDays: 0 },
    });
  });

  it("uses a US-company model", () => {
    expect(explanationModelId).toBe("@cf/meta/llama-3.3-70b-instruct-fp8-fast");
  });
});
