import { act, cleanup, render } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FacilityComparison } from "../../domain/facility-comparison";
import { FacilityComparisonView } from "./FacilityComparisonView";

const emptyComparison: FacilityComparison = {
  periodDays: 30,
  rows: [],
  summary: {
    salesManYen: null,
    salesManYenByCategory: { liftTicket: null, restaurant: null, shop: null, parking: null },
    yoyAveragePercent: null,
    advanceTicketRatioAveragePercent: null,
    visitorCount: null,
  },
};

const allZeroComparison: FacilityComparison = {
  periodDays: 30,
  rows: [{
    facilityId: "facility-a",
    facilityName: "北山エリア",
    salesManYen: 100,
    salesManYenByCategory: { liftTicket: 100, restaurant: null, shop: null, parking: null },
    yoyPercent: 0,
    advanceTicketRatioPercent: null,
    visitorCount: null,
    isSelected: true,
  }],
  summary: {
    salesManYen: 100,
    salesManYenByCategory: { liftTicket: 100, restaurant: null, shop: null, parking: null },
    yoyAveragePercent: 0,
    advanceTicketRatioAveragePercent: null,
    visitorCount: null,
  },
};

function renderComparison(comparison: FacilityComparison) {
  return render(<FacilityComparisonView comparison={comparison} />);
}

function expectZeroReferenceLineAtPlotCentre(container: HTMLElement): void {
  const chart = container.querySelector(".recharts-responsive-container svg");
  const referenceLine = container.querySelector<SVGLineElement>(".recharts-reference-line-line");
  expect(chart).toBeInTheDocument();
  expect(referenceLine).toBeInTheDocument();

  const chartWidth = Number(chart?.getAttribute("width"));
  const plotLeft = 128;
  const plotRight = chartWidth - 48;
  const lineX = Number(referenceLine?.getAttribute("x1"));
  expect(lineX).toBe((plotLeft + plotRight) / 2);
}

describe("FacilityComparisonView year-over-year reference line", () => {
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
    { name: "no facility rows", comparison: emptyComparison },
    { name: "all year-over-year values are zero", comparison: allZeroComparison },
  ])("draws the zero reference line at the plot centre for $name", async ({ comparison }) => {
    vi.useFakeTimers();
    const scenario = renderComparison(comparison);
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expectZeroReferenceLineAtPlotCentre(scenario.container);
  });
});
