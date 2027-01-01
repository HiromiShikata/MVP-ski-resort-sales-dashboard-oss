import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adChannels, type ChannelRow } from "../../domain/ad-site-access-data";
import { readScreenContext } from "../../../ai-question/adapter/presentation/readScreenContext";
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
  const seriesGroup = Array.from(container.querySelectorAll<SVGGElement>("g.recharts-line")).find(
    (group) => group.querySelector(`path.recharts-line-curve[stroke="${stroke}"]`),
  );
  return seriesGroup?.querySelectorAll("circle").length ?? 0;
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
});

describe("AdSiteAccessView lowest-cost mark in the screen context", () => {
  const originalInnerText = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "innerText");

  function visibleInnerText(element: Element): string {
    if (element instanceof HTMLElement || element instanceof SVGElement) {
      if (element.style.visibility === "hidden") return "";
      if (element instanceof HTMLElement && element.style.display === "none") return "";
    }

    return Array.from(element.childNodes)
      .map((node) => {
        if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
        if (node instanceof Element) return visibleInnerText(node);
        return node.textContent ?? "";
      })
      .join("");
  }

  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    Object.defineProperty(HTMLElement.prototype, "innerText", {
      configurable: true,
      get() {
        return visibleInnerText(this);
      },
    });
  });

  afterEach(() => {
    cleanup();
    if (originalInnerText) {
      Object.defineProperty(HTMLElement.prototype, "innerText", originalInnerText);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, "innerText");
    }
    vi.unstubAllGlobals();
  });

  it("separates the cost per purchase from the lowest-cost mark in the text the screen context reads", () => {
    const rows: ChannelRow[] = [
      { channelId: "google", channelName: "Google 広告", cost: 10000, impressions: 2000, clicks: 120, siteVisits: 90, advancePurchases: 2, costPerPurchase: 5000 },
      { channelId: "yahoo", channelName: "Yahoo!広告", cost: 9000, impressions: 1000, clicks: 80, siteVisits: 60, advancePurchases: 2, costPerPurchase: 4500 },
    ];
    const { container } = render(
      <AdSiteAccessView
        channelFilter="all"
        chartData={[]}
        lowestCostPerPurchase={4500}
        onChannelFilterChange={() => undefined}
        rows={rows}
        salesLabel="前売り購入（全体）"
        sessionsLabel="サイト訪問（全体）"
        totalSpend={null}
        visibleChannels={adChannels}
      />,
    );

    const context = readScreenContext(container);

    expect(context).toContain("¥4,500 最も低い");
    expect(context).not.toContain("¥4,500最も低い");
  });
});
