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

});
