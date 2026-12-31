import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MarketTicketPriceMonthlyChart } from "./MarketTicketPriceMonthlyChart";

vi.mock("recharts", () => {
  const passThrough = ({ children }: { children?: React.ReactNode }) => React.createElement("div", null, children);
  const composedChart = ({ data, children }: { data: Array<{ month: string }>; children?: React.ReactNode }) => React.createElement("div", null, data.map((item) => React.createElement("span", { key: item.month }, item.month)), children);
  return { Legend: passThrough, Area: passThrough, Bar: passThrough, CartesianGrid: passThrough, ComposedChart: composedChart, Line: passThrough, ResponsiveContainer: passThrough, Tooltip: passThrough, XAxis: passThrough, YAxis: passThrough };
});

const month = (value: string) => ({ month: value, listCount: 1, listWithDiscountCount: 0, discountMedianPercent: 10, discountMinPercent: 5, discountMaxPercent: 15, listWithPerksCount: 0 });

describe("MarketTicketPriceMonthlyChart", () => {
  afterEach(cleanup);
  it("starts at the earliest object first-sale month and ends the following May", () => {
    render(<MarketTicketPriceMonthlyChart product={{
      listCount: 4, datedListCount: 4, undatedListCount: 0, sellerCount: 2,
      months: [month("2026-01"), month("2026-08"), month("2026-09"), month("2027-05")],
      firstSaleMonth: [{ month: "2026-08", listCount: 2 }, { month: "2026-10", listCount: 1 }],
      priceLevelCount: [], withLimitCount: 0, withPerksCount: 0,
    }} />);

    const chart = screen.getByText("販売開始日が未掲載の料金表 0 件").parentElement as HTMLElement;
    expect(chart).toHaveTextContent("2026-08");
    expect(chart).toHaveTextContent("2027-05");
    expect(chart).not.toHaveTextContent("2026-01");
  });

  it("does not force a fixed minimum width that clips the chart at narrow widths", () => {
    render(<MarketTicketPriceMonthlyChart product={{
      listCount: 1, datedListCount: 1, undatedListCount: 0, sellerCount: 1,
      months: [month("2026-08")], firstSaleMonth: [{ month: "2026-08", listCount: 1 }],
      priceLevelCount: [], withLimitCount: 0, withPerksCount: 0,
    }} />);

    const chart = screen.getByText("販売開始日が未掲載の料金表 0 件").parentElement as HTMLElement;
    expect(chart.innerHTML).not.toContain("min-w-[560px]");
  });
});
