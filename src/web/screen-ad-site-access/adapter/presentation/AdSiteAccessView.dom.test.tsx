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

describe("AdSiteAccessView isolated sessions points", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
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
      expectedAdditionalCircles: 1,
    },
    {
      name: "does not add points for consecutive sessions",
      sessions: [null, 5, 6, 7, null],
      expectedAdditionalCircles: 0,
    },
  ])("$name", async ({ sessions, expectedAdditionalCircles }) => {
    vi.useFakeTimers();
    const baseline = renderChart(chartData(sessions.map(() => null)));
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    const baselineCircleCount = baseline.container.querySelectorAll("circle").length;
    baseline.unmount();

    const scenario = renderChart(chartData(sessions));
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    const scenarioCircleCount = scenario.container.querySelectorAll("circle").length;

    expect(scenarioCircleCount - baselineCircleCount).toBe(expectedAdditionalCircles);
  });
});
