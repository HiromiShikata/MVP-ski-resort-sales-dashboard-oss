import { describe, expect, it } from "vitest";
import { facilityComparisonAggregate } from "./facility-comparison-aggregation";

type RegisteredSalesRecord = { date: string; facilityId: string; category: string; salesYen: number; visitorCount: number | null };

const buildComparisonWithRecords = (selectedFacilityId: string, periodDays: number, records: readonly RegisteredSalesRecord[]) =>
  Reflect.apply(facilityComparisonAggregate, null, [selectedFacilityId, periodDays, records]);

describe("facility comparison sales from registered records", () => {
  it("groups registered sales by facility instead of generating values", () => {
    const records: RegisteredSalesRecord[] = [
      { date: "2026-12-18", facilityId: "facility-a", category: "lift_ticket", salesYen: 120000, visitorCount: 100 },
      { date: "2026-12-19", facilityId: "facility-a", category: "shop", salesYen: 80000, visitorCount: 50 },
      { date: "2026-12-18", facilityId: "facility-b", category: "restaurant", salesYen: 45000, visitorCount: null },
    ];

    const comparison = buildComparisonWithRecords("facility-a", 30, records);

    expect(comparison.rows.map((row: { facilityId: string; salesManYen: number | null }) => [row.facilityId, row.salesManYen])).toEqual([
      ["facility-a", 20],
      ["facility-b", 5],
    ]);
    expect(comparison.summary.salesManYen).toBe(25);
  });

  it("returns null sales values when no records are registered", () => {
    const comparison = buildComparisonWithRecords("facility-a", 30, []);

    expect(comparison.rows).toEqual([]);
    expect(comparison.summary.salesManYen).toBeNull();
    expect(comparison.summary.yoyAveragePercent).toBeNull();
    expect(comparison.summary.advanceTicketRatioAveragePercent).toBeNull();
    expect(comparison.summary.visitorCount).toBeNull();
  });
});
