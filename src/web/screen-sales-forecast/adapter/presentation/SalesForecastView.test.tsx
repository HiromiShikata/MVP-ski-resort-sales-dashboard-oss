import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  forecastSalesByDay,
  summarizeForecast,
} from "../../domain/forecast-sales-by-day";
import type { SalesForecastViewData } from "../../domain/sales-forecast";
import { SalesForecastView } from "./SalesForecastView";

function viewData(areaName: string | null = "長野県"): SalesForecastViewData & { areaName: string | null } {
  const history = {
    days: [{ date: "2026-12-18", salesYen: 120000 }],
    source: "api" as const,
  };
  const forecast = forecastSalesByDay(history.days, 7);
  return {
    history,
    areaName,
    forecast,
    summary: summarizeForecast(forecast),
    chartData: [],
    crowdedDays: [],
    factors: [
      { name: "曜日", detail: "曜日", effectPercent: 10 },
      { name: "祝日・連休", detail: "祝日・連休", effectPercent: 5 },
      {
        name: "天気予報",
        detail: areaName === null ? "気象庁の予報（効果は未算出）" : "気象庁 長野県の予報（効果は未算出）",
        effectPercent: null,
      },
      {
        name: "積雪",
        detail: "ゲレンデの積雪量（効果は未算出）",
        effectPercent: null,
      },
    ],
    rangeLabel: "12/19〜12/25",
    boundaryLabel: "12/18",
  };
}

function unavailableViewData(explanation: { kind: "insufficient_history" | "error"; message: string }): SalesForecastViewData & { areaName: string | null } {
  const history = { days: [{ date: "2026-12-18", salesYen: 120000 }], source: "api" as const };
  return {
    history,
    areaName: "長野県",
    forecast: { ...forecastSalesByDay(history.days, 7), days: [] },
    summary: null,
    chartData: [{ label: "12/18", actual: 12, forecast: null, range: null }],
    crowdedDays: [],
    factors: [
      { name: "曜日", detail: "土日の売上（直近4週の実績から算出）", effectPercent: null },
      { name: "祝日・連休", detail: "期間内の祝日と連休", effectPercent: null },
      { name: "天気予報", detail: "気象庁 長野県の予報（効果は未算出）", effectPercent: null },
      { name: "積雪", detail: "ゲレンデの積雪量（効果は未算出）", effectPercent: null },
    ],
    rangeLabel: "12/23〜12/29",
    boundaryLabel: "12/18",
    explanation,
  };
}

describe("SalesForecastView", () => {
  it.each([
    { areaName: "長野県", expectedHeading: "効いた要因（登録実績と気象庁 長野県の予報から）", expectedDetail: "気象庁 長野県の予報（効果は未算出）" },
    { areaName: null, expectedHeading: "効いた要因（登録実績と気象庁の予報から）", expectedDetail: "気象庁の予報（効果は未算出）" },
  ])("renders forecast factors for areaName $areaName", ({ areaName, expectedHeading, expectedDetail }) => {
    const html = renderToStaticMarkup(<SalesForecastView view={viewData(areaName)} />);
    expect(html.match(/>—</g)).toHaveLength(2);
    expect(html).toContain(expectedDetail);
    expect(html).toContain(expectedHeading);
    if (areaName === null) expect(html).not.toContain("長野県");
    expect(html).toContain("ゲレンデの積雪量（効果は未算出）");
  });

  it("shows the empty state without forecast numbers", () => {
    const html = renderToStaticMarkup(
      <SalesForecastView view={{ status: "empty" } as never} />,
    );

    expect(html).toContain("売上の登録がありません");
    expect(html).toContain("売上を登録すると予測が表示されます");
    expect(html).not.toMatch(/[0-9０-９]/);
    expect(html.match(/—/g)?.length).toBeGreaterThanOrEqual(3);
    expect(html).toContain("日別の実績と予測");
    expect(html).toContain("AI の説明");
  });

  it("shows the failed state without forecast numbers or loading text", () => {
    const html = renderToStaticMarkup(
      <SalesForecastView view={{ status: "failed" } as never} />,
    );

    expect(html).toContain("売上の取得に失敗しました");
    expect(html).not.toContain("売上の実績を読み込んでいます…");
    expect(html).not.toMatch(/[0-9０-９]/);
  });

  it("shows that the forecast comes from sales records when history is loaded", () => {
    const html = renderToStaticMarkup(<SalesForecastView view={viewData()} />);

    expect(html).toContain("売上実績から予測");
  });

  it("shows the explanation panel with API factors and explanation text", () => {
    const html = renderToStaticMarkup(
      <SalesForecastView
        view={
          {
            ...viewData(),
            explanation: "天候と前売り券の実績をもとに算出しました",
          } as never
        }
      />,
    );
    expect(html).toContain("AI の説明");
    expect(html).toContain("曜日");
    expect(html).toContain("天候と前売り券の実績をもとに算出しました");
  });

  it("shows the daily limit message for a daily limit explanation outcome", () => {
    const limitMessage = "本日の質問回数の上限に達しました。明日またお試しください";
    const html = renderToStaticMarkup(
      <SalesForecastView
        view={{
          ...viewData(),
          explanation: { kind: "daily_limit_reached", message: limitMessage },
        } as never}
      />,
    );

    expect(html).toContain(limitMessage);
  });

  it.each([
    { kind: "insufficient_history" as const, message: "登録が足りないため、説明はありません", reason: "登録が足りないため、説明はありません", expectedForecastHeading: "来週の予測売上（12/23〜12/29）" },
    { kind: "error" as const, message: "AIから説明を取得できませんでした", reason: "AIから説明を取得できませんでした", expectedForecastHeading: "来週の予測売上（12/23〜12/29）" },
  ])("shows the $kind explanation reason with the forecast", ({ kind, message, reason, expectedForecastHeading }) => {
    const html = renderToStaticMarkup(<SalesForecastView view={unavailableViewData({ kind, message })} />);

    expect(html).toContain(reason);
    expect(html).toContain(expectedForecastHeading);
  });

  it("shows no amount, range, crowded-day sentence, or forecast digits when there is no predicted day", () => {
    const html = renderToStaticMarkup(<SalesForecastView view={unavailableViewData({ kind: "insufficient_history", message: "登録が足りないため、説明はありません" })} />);

    expect(html).toContain("来週の予測売上（12/23〜12/29）");
    expect(html).toContain("予測範囲 —");
    expect(html).toContain("同じ曜日の売上が3回分以上で予測を表示します");
    expect(html).toContain("—");
    expect(html).not.toContain("平均の1.2倍を超える日はありません");
    expect(html).not.toContain("12 万円");
  });

  it("shows the count of predicted days in the summary note", () => {
    const data = viewData();
    const html = renderToStaticMarkup(
      <SalesForecastView view={{ ...data, summary: { totalYen: 321000, lowerYen: 300000, upperYen: 340000 }, forecast: { ...data.forecast, days: data.forecast.days.slice(0, 2) } } as never} />,
    );

    expect(html).toContain("予測できた2日分の合計");
  });

});
