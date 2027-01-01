import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adChannels } from "../../domain/ad-site-access-data";
import type { AdSiteAccessChartData } from "./AdSiteAccessView";
import { AdSiteAccessView } from "./AdSiteAccessView";

function chartData(sessions: Array<number | null>): AdSiteAccessChartData[] {
  return sessions.map((value, index) => ({
    label: `週${index + 1}`,
    sessions: value,
    advanceTicketSales: null,
    google: null,
    yahoo: null,
    meta: null,
    line: null,
    flyer: null,
  }));
}

function renderChart(data: AdSiteAccessChartData[]) {
  return render(
    <AdSiteAccessView
      channelFilter="all"
      chartData={data}
      lowestCostPerPurchase={null}
      onChannelFilterChange={() => undefined}
      rows={[]}
      salesLabel="前売り購入（全体）"
      sessionsLabel="サイト訪問（全体）"
      totalSpend={null}
      visibleChannels={adChannels}
    />,
  );
}

function seriesCircleCount(container: HTMLElement, stroke: string): number {
  return Array.from(container.querySelectorAll<SVGCircleElement>("g.recharts-line-dots circle")).filter(
    (circle) => circle.getAttribute("fill") === stroke,
  ).length;
}

function renderLineChart(data: AdSiteAccessChartData[]) {
  return renderChart(data);
}

function lineChart(container: HTMLElement): SVGSVGElement | null {
  const title = Array.from(container.querySelectorAll<HTMLHeadingElement>("h2")).find(
    (heading) => heading.textContent === "サイト訪問と前売り購入（週別）",
  );
  const card = title?.closest("div.rounded-lg");
  return card?.querySelector<SVGSVGElement>("svg.recharts-surface:not([aria-label])") ?? null;
}

function lineChartYAxisLines(chart: SVGSVGElement): SVGLineElement[] {
  return Array.from(chart.querySelectorAll<SVGLineElement>(".recharts-yAxis .recharts-cartesian-axis-line"));
}

describe("AdSiteAccessView isolated sessions points", () => {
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
      name: "adds one point for an isolated session",
      sessions: [null, 5, null],
      expectedCircles: 1,
    },
    {
      name: "does not add points for consecutive sessions",
      sessions: [null, 5, 6, 7, null],
      expectedCircles: 0,
    },
  ])("$name", async ({ sessions, expectedCircles }) => {
    vi.useFakeTimers();
    const scenario = renderChart(chartData(sessions));
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    expect(seriesCircleCount(scenario.container, "#2F5E9E")).toBe(expectedCircles);
  });

  it.each([
    { name: "all values are null", sessions: [null, null, null], sales: [null, null, null], drawsLines: false },
    { name: "values exist", sessions: [1, null, null], sales: [null, 2, null], drawsLines: true },
  ])("draws both line-chart axis lines when $name", async ({ sessions, sales, drawsLines }) => {
    vi.useFakeTimers();
    const scenario = renderLineChart(sessions.map((value, index) => ({
      ...chartData([value])[0],
      advanceTicketSales: sales[index],
    })));
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    const chart = lineChart(scenario.container);
    expect(chart).not.toBeNull();
    expect(lineChartYAxisLines(chart as SVGSVGElement)).toHaveLength(drawsLines ? 2 : 0);
  });
});
