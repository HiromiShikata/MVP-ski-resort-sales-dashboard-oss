import { act, render, screen, within } from "@testing-library/react";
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

describe("AdvanceTicketLeadTimeView cumulative chart", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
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

  it("states today's cumulative tickets per season in text, with 未登録 for a missing value", () => {
    const { container } = render(<AdvanceTicketLeadTimeView data={data} />);
    expect(container).toHaveTextContent("今日時点の前売り累計: 今シーズン 3枚、昨年 2枚、前年比 ＋50%（昨年の同じ月日までの累計と比べる）");
  });

  it("keeps each today value on one line while the sentence stays one text", () => {
    const { container } = render(<AdvanceTicketLeadTimeView data={data} />);
    const sentence = container.querySelector<HTMLElement>("p.mt-3");
    if (!sentence) throw new Error("today sentence is not rendered");
    expect(sentence.textContent).toBe("今日時点の前売り累計: 今シーズン 3枚、昨年 2枚、前年比 ＋50%（昨年の同じ月日までの累計と比べる）");
    for (const value of ["今シーズン 3枚", "昨年 2枚", "前年比 ＋50%"]) {
      expect(within(sentence).getByText(value)).toHaveClass("whitespace-nowrap");
    }
  });

  it("shows 未登録 for a season without a value today", () => {
    const { container } = render(<AdvanceTicketLeadTimeView data={{ ...data, cumulative: [{ daysFromSeasonStart: 0, label: "7/1", thisSeasonTickets: 1, lastSeasonTickets: null }], yearOverYearPercent: null }} />);
    expect(container).toHaveTextContent("今日時点の前売り累計: 今シーズン 1枚、昨年 未登録、前年比 —（昨年の同じ月日までの累計と比べる）");
  });
});
