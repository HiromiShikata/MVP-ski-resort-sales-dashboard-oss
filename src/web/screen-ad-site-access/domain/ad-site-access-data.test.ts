import { describe, expect, it } from "vitest";
import { buildAdWeeks, costPerPurchase, weekCountForPeriod } from "./ad-site-access-data";

const adRecords = [
  { id: "ad-1", facilityId: "facility-a", recordDate: "2026-12-01", adCostYen: 10_000, impressionCount: 1_000, clickCount: 100, siteSessionCount: 80 },
  { id: "ad-2", facilityId: "facility-a", recordDate: "2026-12-08", adCostYen: 20_000, impressionCount: 2_000, clickCount: 200, siteSessionCount: 160 },
];

const advanceTickets = [
  { id: "ticket-1", facilityId: "facility-a", purchaseDate: "2026-12-01", usageDate: "2026-12-20", ticketType: "full_day", ticketCount: 2, amountYen: 20_000 },
  { id: "ticket-2", facilityId: "facility-a", purchaseDate: "2026-12-08", usageDate: "2026-12-20", ticketType: "half_day", ticketCount: 3, amountYen: 15_000 },
];

describe("weekCountForPeriod", () => {
  it.each([
    { periodDays: 1, expected: 1 },
    { periodDays: 7, expected: 1 },
    { periodDays: 30, expected: 4 },
    { periodDays: 56, expected: 8 },
  ])("returns $expected weeks for $periodDays days", ({ periodDays, expected }) => {
    expect(weekCountForPeriod(periodDays)).toBe(expected);
  });
});

describe("buildAdWeeks", () => {
  it("aggregates ad metrics and advance-ticket purchases by week", () => {
    const weeks = buildAdWeeks("facility-a", 14, [], adRecords, advanceTickets);
    const recordedWeeks = weeks.filter((week) => Object.values(week.channels).some((metrics) => metrics.cost !== null));

    expect(recordedWeeks).toHaveLength(2);
    expect(recordedWeeks.reduce((sum, week) => sum + Object.values(week.channels).reduce((weekSum, metrics) => weekSum + (metrics.cost ?? 0), 0), 0)).toBe(30_000);
    expect(recordedWeeks.reduce((sum, week) => sum + Object.values(week.channels).reduce((weekSum, metrics) => weekSum + (metrics.impressions ?? 0), 0), 0)).toBe(3_000);
    expect(recordedWeeks.reduce((sum, week) => sum + Object.values(week.channels).reduce((weekSum, metrics) => weekSum + (metrics.clicks ?? 0), 0), 0)).toBe(300);
    expect(recordedWeeks.reduce((sum, week) => sum + Object.values(week.channels).reduce((weekSum, metrics) => weekSum + (metrics.siteVisits ?? 0), 0), 0)).toBe(240);
    expect(weeks.reduce((sum, week) => sum + (week.organicAdvancePurchases ?? 0), 0)).toBe(5);
  });

  it("keeps weeks without source records null and does not count a purchase twice", () => {
    const weeks = buildAdWeeks("facility-a", 21, [], adRecords, advanceTickets);

    expect(weeks.filter((week) => week.organicAdvancePurchases === null)).toHaveLength(1);
    expect(weeks.reduce((sum, week) => sum + (week.organicAdvancePurchases ?? 0), 0)).toBe(5);
  });

  it("does not fabricate metrics for a facility without records", () => {
    const weeks = buildAdWeeks("facility-without-data", 14, [], [], []);

    expect(weeks.every((week) => Object.values(week.channels).every((metrics) => metrics.cost === null && metrics.impressions === null && metrics.clicks === null && metrics.siteVisits === null))).toBe(true);
    expect(weeks.every((week) => week.organicAdvancePurchases === null)).toBe(true);
  });
});

describe("costPerPurchase", () => {
  it.each([
    { cost: 100_000, purchases: 40, expected: 2_500 },
    { cost: 5_000, purchases: 0, expected: null },
    { cost: null, purchases: 5, expected: null },
  ])("returns $expected for cost $cost and $purchases purchases", ({ cost, purchases, expected }) => {
    expect(costPerPurchase(cost, purchases)).toBe(expected);
  });
});
