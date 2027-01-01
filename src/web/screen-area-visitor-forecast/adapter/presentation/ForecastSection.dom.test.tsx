import { act, cleanup, render } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import { ForecastSection } from "./ForecastSection";

const data: AreaVisitorForecast = {
  area: "ski-area",
  unit: "thousand_visitors",
  history: [],
  forecast: {
    season: "2026-27",
    createdAt: "2026-12-28T00:00:00Z",
    method: "visitors_only",
    months: [12, 1, 2, 3].map((month) => ({
      month,
      meanThousand: 100,
      lowThousand: 90,
      highThousand: 110,
      actualThousand: null,
    })),
  },
  accuracy: [],
  backtestTotals: [],
  revenueCheck: { rows: [] },
  savedForecasts: [],
};

describe("ForecastSection forecast mean dots", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(500);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(320);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 500, height: 320, top: 0, right: 500, bottom: 320, left: 0, x: 0, y: 0, toJSON: () => undefined,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps a top-domain forecast mean dot outside the plot clip path", async () => {
    vi.useFakeTimers();
    const scenario = render(<ForecastSection data={data} />);
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    const meanDots = Array.from(scenario.container.querySelectorAll<SVGGElement>("g.recharts-line-dots"))
      .find((group) => group.querySelectorAll("circle").length === 4);
    expect(meanDots).toBeInTheDocument();
    expect(meanDots?.querySelectorAll("circle")).toHaveLength(4);
    const clipPath = meanDots?.getAttribute("clip-path");
    expect(clipPath).toMatch(/^url\(#clipPath-dots-/);
    const clipId = clipPath?.match(/^url\(#(.+)\)$/)?.[1];
    const dotsClipRect = scenario.container.querySelector<SVGRectElement>(`#${clipId} rect`);
    const plotClipRect = Array.from(scenario.container.querySelectorAll<SVGRectElement>('clipPath[id^="clipPath-"]:not([id^="clipPath-dots-"]) rect'))[0];
    expect(dotsClipRect).toBeInTheDocument();
    expect(plotClipRect).toBeInTheDocument();
    expect(Number(dotsClipRect?.getAttribute("y"))).toBeLessThan(Number(plotClipRect?.getAttribute("y")));
  });

  it("paints every past-season line above the forecast mean dots", async () => {
    vi.useFakeTimers();
    const scenario = render(
      <ForecastSection
        data={{
          ...data,
          history: [
            {
              season: "2024-25",
              months: [12, 1, 2, 3].map((month) => ({ month, visitorsThousand: 80 })),
              totalThousand: 320,
            },
            {
              season: "2025-26",
              months: [12, 1, 2, 3].map((month) => ({ month, visitorsThousand: 120 })),
              totalThousand: 480,
            },
          ],
        }}
      />,
    );
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    const meanDots = Array.from(scenario.container.querySelectorAll<SVGGElement>("g.recharts-line-dots"))
      .find((group) => group.querySelectorAll("circle").length === 4);
    const meanDotCircles = Array.from(meanDots?.querySelectorAll("circle") ?? []);
    const pastSeasonLines = Array.from(
      scenario.container.querySelectorAll<SVGPathElement>("path.recharts-line-curve"),
    ).filter((path) => path.getAttribute("stroke") !== "#2F5E9E");
    expect(meanDots).toBeInTheDocument();
    expect(meanDotCircles).toHaveLength(4);
    expect(pastSeasonLines).toHaveLength(2);

    const svgElements = Array.from(scenario.container.querySelectorAll("svg *"));
    const meanDotIndexes = meanDotCircles.map((circle) => svgElements.indexOf(circle));
    pastSeasonLines.forEach((line) => {
      expect(svgElements.indexOf(line)).toBeGreaterThan(Math.max(...meanDotIndexes));
    });
  });
});
