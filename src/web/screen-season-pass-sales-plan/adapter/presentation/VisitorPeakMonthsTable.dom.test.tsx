import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { VisitorPeakMonthsTable } from "./VisitorPeakMonthsTable";

describe("VisitorPeakMonthsTable", () => {
  afterEach(cleanup);

  it("lists each month with its average in thousands, in the given order", () => {
    render(
      <VisitorPeakMonthsTable
        averages={[
          { month: 2, averageThousand: 262.4 },
          { month: 1, averageThousand: 261 },
        ]}
        period="2016-17〜2025-26 シーズン"
      />,
    );

    const rows = screen.getAllByRole("row").slice(1);
    expect(rows.map((row) => row.textContent)).toEqual(["2月262.4", "1月261.0"]);
    expect(screen.getByText(/資料の名前は出していません/)).toBeInTheDocument();
  });

  it("says that no average can be shown when there is no season", () => {
    render(<VisitorPeakMonthsTable averages={[]} period={null} />);

    expect(screen.getByText("来場者数の実績がないため、月別の平均は出せません")).toBeInTheDocument();
  });
});
