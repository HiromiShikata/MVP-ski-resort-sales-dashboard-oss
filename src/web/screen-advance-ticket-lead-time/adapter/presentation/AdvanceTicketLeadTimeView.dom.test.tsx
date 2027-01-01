import { act, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdvanceTicketLeadTimeView } from "./AdvanceTicketLeadTimeView";

const data = {
  buckets: [
    { key: "8-plus-days" as const, label: "8日以上前", sharePercent: 50 },
    { key: "3-7-days" as const, label: "3〜7日前", sharePercent: 25 },
    { key: "0-2-days" as const, label: "0〜2日前", sharePercent: 25 },
  ],
  cumulative: [
    { daysFromSeasonStart: 0, label: "7/1", thisSeasonTickets: 1, lastSeasonTickets: 1 },
    { daysFromSeasonStart: 1, label: "7/2", thisSeasonTickets: 1, lastSeasonTickets: 2 },
    { daysFromSeasonStart: 2, label: "7/3", thisSeasonTickets: 3, lastSeasonTickets: 2 },
  ],
  yearOverYearPercent: 50,
  isBelowLastSeason: false,
} as const;

const emptyData = {
  ...data,
  cumulative: data.cumulative.map((point) => ({
    ...point,
    thisSeasonTickets: null,
    lastSeasonTickets: null,
  })),
};

function renderChart(chartData: typeof data | typeof emptyData) {
  return render(<AdvanceTicketLeadTimeView data={chartData} />);
}

function yAxisLine(container: HTMLElement): SVGLineElement | null {
  return container.querySelector(".recharts-yAxis .recharts-cartesian-axis-line");
}

describe("AdvanceTicketLeadTimeView cumulative chart", () => {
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
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps both season lines and marks only the latest current-season point", async () => {
    vi.useFakeTimers();
    const { container } = render(<AdvanceTicketLeadTimeView data={data} />);

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("今シーズン")).toBeInTheDocument();
    expect(screen.getByText("昨年")).toBeInTheDocument();
    expect(container.querySelectorAll(".recharts-line-curve")).toHaveLength(2);
    expect(container.querySelectorAll("circle")).toHaveLength(1);
  });

  it.each([
    { name: "all values are null", chartData: emptyData, drawsLine: false },
    { name: "at least one value is a number", chartData: data, drawsLine: true },
  ])("$name", async ({ chartData, drawsLine }) => {
    vi.useFakeTimers();
    const scenario = renderChart(chartData);
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    expect(Boolean(yAxisLine(scenario.container))).toBe(drawsLine);
  });
});
