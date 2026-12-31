import { describe, expect, it } from "vitest";
import { buildAdWeeks, buildChannelRows, summarizeWeeks, weekCountForPeriod, type AdWeek } from "./ad-site-access-data";

const adRecords = [
  { id: "ad-1", facilityId: "facility-a", recordDate: "2026-12-01", channel: "google", adCostYen: 10_000, impressionCount: 1_000, clickCount: 100, siteSessionCount: 80 },
  { id: "ad-2", facilityId: "facility-a", recordDate: "2026-12-08", channel: "line", adCostYen: 20_000, impressionCount: 2_000, clickCount: 200, siteSessionCount: 160 },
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

  it("keeps each paid channel separate and adds organic sessions only to total visits", () => {
    const weeks = buildAdWeeks("facility-a", 14, [], [
      ...adRecords,
      { id: "ad-organic", facilityId: "facility-a", recordDate: "2026-12-08", channel: "organic", adCostYen: null, impressionCount: null, clickCount: null, siteSessionCount: 50 },
    ], []);
    const recordedWeeks = weeks.filter((week) => week.channels.google.siteVisits !== null || week.channels.line.siteVisits !== null || week.organicSessions !== null);
    expect(recordedWeeks.map((week) => ({ google: week.channels.google.cost, line: week.channels.line.cost, organic: week.organicSessions }))).toEqual([
      { google: 10_000, line: null, organic: null },
      { google: null, line: 20_000, organic: 50 },
    ]);
    expect(recordedWeeks.every((week) => week.channels.google.advancePurchases === null)).toBe(true);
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

const paidRecord = (id: string, recordDate: string, advancePurchaseCount: number | null, adCostYen: number) => ({
  id,
  facilityId: "facility-a",
  recordDate,
  channel: "google",
  adCostYen,
  impressionCount: 1_000,
  clickCount: 100,
  siteSessionCount: 80,
  advancePurchaseCount,
});

describe("buildChannelRows advance purchases", () => {
  it.each([
    { name: "sums the registered counts and divides the cost of those weeks by the sum", records: [paidRecord("p-1", "2026-12-01", 4, 10_000), paidRecord("p-2", "2026-12-08", 1, 5_000)], expected: { advancePurchases: 5, costPerPurchase: 3_000 } },
    { name: "leaves an unregistered week out of both the count and the cost per purchase", records: [paidRecord("p-1", "2026-12-01", null, 10_000), paidRecord("p-2", "2026-12-08", 3, 5_000)], expected: { advancePurchases: 3, costPerPurchase: 1_667 } },
    { name: "shows a dash for cost per purchase when the registered count is zero", records: [paidRecord("p-1", "2026-12-01", 0, 10_000)], expected: { advancePurchases: 0, costPerPurchase: null } },
    { name: "shows a dash for both when no count is registered", records: [paidRecord("p-1", "2026-12-01", null, 10_000)], expected: { advancePurchases: null, costPerPurchase: null } },
  ])("$name", ({ records, expected }) => {
    const weeks = buildAdWeeks("facility-a", 14, [], records, []);
    const [row] = buildChannelRows(weeks, "google");
    expect({ advancePurchases: row.advancePurchases, costPerPurchase: row.costPerPurchase }).toEqual(expected);
  });
});

describe("summarizeWeeks", () => {
  it("sums non-null values without turning a partial period into a dash", () => {
    const weeks = [
      {
        label: "第1週",
        channels: {
          google: { cost: 10_000, impressions: 1_000, clicks: 100, siteVisits: 80, advancePurchases: null },
          yahoo: { cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null },
          meta: { cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null },
          line: { cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null },
          flyer: { cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null },
        },
        organicSessions: null,
        organicAdvancePurchases: null,
      },
      {
        label: "第2週",
        channels: {
          google: { cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null },
          yahoo: { cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null },
          meta: { cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null },
          line: { cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null },
          flyer: { cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null },
        },
        organicSessions: null,
        organicAdvancePurchases: null,
      },
    ] as AdWeek[];
    const summaries = summarizeWeeks(weeks, "all");
    expect(summaries.map((summary) => summary.label)).toEqual(["第1週", "第2週"]);
    expect(summaries.map((summary) => summary.totalSpend)).toEqual([10_000, null]);
    expect(summaries.map((summary) => summary.sessions)).toEqual([80, null]);
    expect(summaries.reduce((sum, summary) => sum + (summary.totalSpend ?? 0), 0)).toBe(10_000);
  });
});
