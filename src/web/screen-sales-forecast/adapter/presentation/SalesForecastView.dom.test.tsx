import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forecastSalesByDay } from "../../domain/forecast-sales-by-day";
import type { ChartPoint, SalesForecastViewData } from "../../domain/sales-forecast";
import { SalesForecastView } from "./SalesForecastView";

function viewWithChartData(chartData: ChartPoint[]): SalesForecastViewData & { areaName: string | null } {
  const history = {
    days: [{ date: "2026-12-18", salesYen: 120000 }],
    source: "api" as const,
  };
  const forecast = forecastSalesByDay(history.days, 7);
  return {
    history,
    areaName: "長野県",
    forecast,
    summary: null,
    chartData,
    crowdedDays: [],
    factors: [
      { name: "曜日", detail: "曜日", effectPercent: 10 },
      { name: "祝日・連休", detail: "祝日・連休", effectPercent: 5 },
      { name: "天気予報", detail: "気象庁 長野県の予報（効果は未算出）", effectPercent: null },
      { name: "積雪", detail: "ゲレンデの積雪量（効果は未算出）", effectPercent: null },
    ],
    rangeLabel: "12/19〜12/25",
    boundaryLabel: "12/18",
  };
}

function chartData(actual: Array<number | null>): ChartPoint[] {
  return actual.map((value, index) => ({
    label: `12/${18 + index}`,
    actual: value,
    forecast: 20 + index,
    range: null,
  }));
}

function renderChart(data: ChartPoint[]) {
  return render(<SalesForecastView view={viewWithChartData(data)} />);
}

function seriesCircleCount(container: HTMLElement, stroke: string): number {
  // Recharts 3 renders a line's dots in a sibling `g.recharts-line-dots` layer, not inside `g.recharts-line`.
  return Array.from(container.querySelectorAll<SVGCircleElement>("g.recharts-line-dots circle")).filter(
    (circle) => circle.getAttribute("fill") === stroke,
  ).length;
}

describe("SalesForecastView isolated actual points", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(500);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(256);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 500, height: 256, top: 0, right: 500, bottom: 256, left: 0, x: 0, y: 0, toJSON: () => undefined,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    {
      name: "adds one point for an isolated actual value",
      actual: [null, 5, null],
      expectedCircles: 1,
    },
    {
      name: "does not add points for consecutive actual values",
      actual: [null, 5, 6, 7, null],
      expectedCircles: 0,
    },
  ])("$name", async ({ actual, expectedCircles }) => {
    vi.useFakeTimers();
    const scenario = renderChart(chartData(actual));
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    expect(seriesCircleCount(scenario.container, "#565960")).toBe(expectedCircles);
  });
});
