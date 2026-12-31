import { describe, expect, it } from "vitest";
import { buildAdvanceTicketLeadTimeData, formatYearOverYearPercent } from "./advanceTicketLeadTimeData";

const tickets = [
  { id: "ticket-1", facilityId: "facility-a", purchaseDate: "2026-12-01", usageDate: "2026-12-10", ticketType: "full_day", ticketCount: 2, amountYen: 20_000 },
  { id: "ticket-2", facilityId: "facility-a", purchaseDate: "2026-12-08", usageDate: "2026-12-10", ticketType: "half_day", ticketCount: 3, amountYen: 15_000 },
  { id: "ticket-3", facilityId: "facility-a", purchaseDate: "2026-12-10", usageDate: "2026-12-10", ticketType: "full_day", ticketCount: 1, amountYen: 10_000 },
  { id: "ticket-4", facilityId: "facility-a", purchaseDate: "2025-12-01", usageDate: "2025-12-10", ticketType: "full_day", ticketCount: 4, amountYen: 40_000 },
];

describe("buildAdvanceTicketLeadTimeData", () => {
  it("computes lead-time shares from ticket quantities, not sales records", () => {
    const data = buildAdvanceTicketLeadTimeData("facility-a", 30, tickets);

    expect(data.buckets.map((bucket) => bucket.label)).toEqual(["8日以上前", "3〜7日前", "0〜2日前"]);
    expect(data.buckets.map((bucket) => bucket.sharePercent)).toEqual([33, 50, 17]);
  });

  it("returns seasonal cumulative counts, year-over-year percentage, and below-last-season status", () => {
    const data = buildAdvanceTicketLeadTimeData("facility-a", 30, tickets);

    expect(data.cumulative.some((point) => point.thisSeasonTickets !== null)).toBe(true);
    expect(data.cumulative.some((point) => point.lastSeasonTickets !== null)).toBe(true);
    expect(data.yearOverYearPercent).toBe(50);
    expect(data.isBelowLastSeason).toBe(false);
  });

  it("returns null calculated values when no tickets exist", () => {
    const data = buildAdvanceTicketLeadTimeData("facility-a", 30, []);

    expect(data.buckets.every((bucket) => bucket.sharePercent === null)).toBe(true);
    expect(data.cumulative.every((point) => point.thisSeasonTickets === null && point.lastSeasonTickets === null)).toBe(true);
    expect(data.yearOverYearPercent).toBeNull();
  });
});

describe("formatYearOverYearPercent", () => {
  it.each([
    { percent: -12, expected: "−12%" },
    { percent: 0, expected: "＋0%" },
    { percent: 8, expected: "＋8%" },
  ])("formats $percent as $expected", ({ percent, expected }) => expect(formatYearOverYearPercent(percent)).toBe(expected));
});
