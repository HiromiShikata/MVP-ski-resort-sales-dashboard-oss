import { describe, expect, it } from "vitest";
import { facilityComparisonAggregate } from "./facility-comparison-aggregation";

const sales = [
  { date: "2026-12-31", facilityId: "facility-a", category: "liftTicket", salesYen: 100_000, visitorCount: 10 },
  { date: "2026-12-25", facilityId: "facility-a", category: "restaurant", salesYen: 50_000, visitorCount: null },
  { date: "2026-01-01", facilityId: "facility-a", category: "liftTicket", salesYen: 100_000, visitorCount: 5 },
  { date: "2026-12-31", facilityId: "facility-b", category: "liftTicket", salesYen: 200_000, visitorCount: 20 },
];
const advanceTickets = [
  { facilityId: "facility-a", usageDate: "2026-12-28", amountYen: 75_000 },
  { facilityId: "facility-a", usageDate: "2026-12-20", amountYen: 999_000 },
  { facilityId: "facility-b", usageDate: "2026-12-30", amountYen: 10_000 },
];
const facilities = [
  { id: "facility-a", name: "A" },
  { id: "facility-b", name: "B" },
  { id: "facility-c", name: "C" },
];

describe("facilityComparisonAggregate", () => {
  it("sums every visible facility over the period ending at the latest registered date", () => {
    const comparison = facilityComparisonAggregate("facility-a", 7, sales, facilities, advanceTickets);
    const rowA = comparison.rows.find((row) => row.facilityId === "facility-a");
    const rowB = comparison.rows.find((row) => row.facilityId === "facility-b");

    expect(rowA).toMatchObject({ salesManYen: 15, visitorCount: 10, isSelected: true });
    expect(rowB).toMatchObject({ salesManYen: 20, visitorCount: 20, isSelected: false });
    expect(comparison.summary.salesManYen).toBe(35);
    expect(comparison.summary.visitorCount).toBe(30);
  });

  it("computes year-over-year against the window shifted by 364 days and the advance ticket ratio within the period", () => {
    const comparison = facilityComparisonAggregate("facility-a", 7, sales, facilities, advanceTickets);
    const rowA = comparison.rows.find((row) => row.facilityId === "facility-a");
    const rowB = comparison.rows.find((row) => row.facilityId === "facility-b");

    expect(rowA).toMatchObject({ yoyPercent: 50, advanceTicketRatioPercent: 50 });
    expect(rowB).toMatchObject({ yoyPercent: null, advanceTicketRatioPercent: 5 });
    expect(comparison.summary.yoyAveragePercent).toBe(50);
    expect(comparison.summary.advanceTicketRatioAveragePercent).toBe(28);
  });

  it("returns null for a facility with no registered sales in the period", () => {
    const comparison = facilityComparisonAggregate("facility-a", 7, sales, facilities, advanceTickets);
    const rowC = comparison.rows.find((row) => row.facilityId === "facility-c");

    expect(rowC).toMatchObject({ salesManYen: null, yoyPercent: null, advanceTicketRatioPercent: null, visitorCount: null });
  });

  it("returns null only for the advance-ticket ratio of a facility whose tickets are unavailable, keeping its sales", () => {
    const comparison = facilityComparisonAggregate("facility-a", 7, sales, facilities, advanceTickets, ["facility-a"]);
    const rowA = comparison.rows.find((row) => row.facilityId === "facility-a");
    const rowB = comparison.rows.find((row) => row.facilityId === "facility-b");

    expect(rowA).toMatchObject({ salesManYen: 15, advanceTicketRatioPercent: null });
    expect(rowB).toMatchObject({ salesManYen: 20, advanceTicketRatioPercent: 5 });
    expect(comparison.summary).toMatchObject({ salesManYen: 35, advanceTicketRatioAveragePercent: 5 });
  });

  it("returns null summary values when nothing is registered", () => {
    const comparison = facilityComparisonAggregate("", 7, [], [], []);

    expect(comparison.rows).toEqual([]);
    expect(comparison.summary).toMatchObject({ salesManYen: null, yoyAveragePercent: null, advanceTicketRatioAveragePercent: null, visitorCount: null });
  });
});
