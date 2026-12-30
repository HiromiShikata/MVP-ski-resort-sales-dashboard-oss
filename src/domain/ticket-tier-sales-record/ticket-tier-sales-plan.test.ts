import { describe, expect, it } from "vitest";
import {
  projectByDayOutcome,
  projectByTierOutcome,
  recordedSalesOutcome,
  verifyProjection,
  type TicketTierSalesRecord,
} from "./ticket-tier-sales-plan";

const record = (overrides: Partial<TicketTierSalesRecord>): TicketTierSalesRecord => ({
  id: "record-id", facilityId: "facility-a", ticketType: "season_pass", season: "2026-27",
  tierName: "早割", saleDate: "2026-10-01", priceYen: 100, perks: "リフト券付き",
  ticketCount: 2, quantityLimit: 8, createdAt: "2026-10-01T00:00:00.000Z", ...overrides,
});

const cappedRecords = [
  record({ id: "a1", tierName: "早割", saleDate: "2026-10-01", ticketCount: 2 }),
  record({ id: "a2", tierName: "早割", saleDate: "2026-10-03", ticketCount: 3 }),
  record({ id: "b1", tierName: "通常", saleDate: "2026-10-04", priceYen: 80, ticketCount: 4 }),
];

describe("ticket tier sales plan outcomes", () => {
  it.each([
    ["recorded outcome", recordedSalesOutcome(cappedRecords), { soldOutDate: "2026-10-04", totalCount: 8, salesYen: 740 }],
    ["day projection", projectByDayOutcome(cappedRecords, { 早割: "2026-10-01", 通常: "2026-10-04" }), { soldOutDate: "2026-10-04", totalCount: 8, salesYen: 740 }],
    ["tier projection", projectByTierOutcome(cappedRecords, { 早割: "2026-10-01", 通常: "2026-10-04" }), { soldOutDate: "2026-10-04", totalCount: 8, salesYen: 790 }],
  ])("computes the capped %s", (_name, outcome, expected) => expect(outcome).toEqual(expected));

  it("truncates the row that crosses the quantity cap", () => {
    expect(recordedSalesOutcome(cappedRecords)).toEqual({ soldOutDate: "2026-10-04", totalCount: 8, salesYen: 740 });
  });

  it("returns null soldOutDate when no quantity cap is recorded", () => {
    const records = cappedRecords.map((item) => ({ ...item, quantityLimit: null }));
    expect(recordedSalesOutcome(records)).toEqual({ soldOutDate: null, totalCount: 9, salesYen: 820 });
  });

  it("uses the recorded tier starts when the start-date map is empty", () => {
    const records = [
      record({ id: "early", tierName: "早割", saleDate: "2026-10-01", ticketCount: 2, quantityLimit: null }),
      record({ id: "regular", tierName: "通常", saleDate: "2026-10-02", priceYen: 80, ticketCount: 3, quantityLimit: null }),
    ];
    const recorded = recordedSalesOutcome(records);
    expect(projectByDayOutcome(records, {})).toEqual(recorded);
    expect(projectByTierOutcome(records, {})).toEqual(recorded);
  });

  it("rejects tier starts that are not strictly increasing in tier order", () => {
    const message = "段階の開始日は、前の段階より後の日にしてください";
    expect(() => projectByDayOutcome(cappedRecords, { 早割: "2026-10-04", 通常: "2026-10-04" })).toThrow(message);
    expect(() => projectByTierOutcome(cappedRecords, { 早割: "2026-10-04", 通常: "2026-10-04" })).toThrow(message);
  });

  it("accepts recorded tiers that share their first sale date", () => {
    const records = [
      record({ id: "adult", tierName: "大人", saleDate: "2026-10-01", ticketCount: 2, priceYen: 100, quantityLimit: null }),
      record({ id: "child", tierName: "子供", saleDate: "2026-10-01", ticketCount: 3, priceYen: 80, quantityLimit: null }),
      record({ id: "adult-later", tierName: "大人", saleDate: "2026-10-02", ticketCount: 1, priceYen: 100, quantityLimit: null }),
    ];
    const outcome = recordedSalesOutcome(records);

    expect(outcome).toEqual({ soldOutDate: null, totalCount: 6, salesYen: 540 });
    expect(outcome.unitsPerDayByTier).toEqual({ 大人: 1.5, 子供: 3 });
    expect(projectByDayOutcome(records, {})).toEqual(outcome);
    expect(projectByTierOutcome(records, {})).toEqual(outcome);
  });

  it("uses unrounded averages before rounding the tier projection", () => {
    const records = [
      record({ id: "early-1", tierName: "早割", saleDate: "2026-10-01", ticketCount: 1, quantityLimit: null }),
      record({ id: "early-2", tierName: "早割", saleDate: "2026-10-03", ticketCount: 1, quantityLimit: null }),
      record({ id: "regular", tierName: "通常", saleDate: "2026-10-04", priceYen: 80, ticketCount: 1, quantityLimit: null }),
    ];
    expect(projectByTierOutcome(records, { 早割: "2026-10-01", 通常: "2026-10-04" })).toEqual({ soldOutDate: null, totalCount: 4, salesYen: 380 });
  });

  it("verifies the latest season against the previous season by both projection methods", () => {
    const previous = [
      record({ id: "p1", season: "2025-26", tierName: "早割", saleDate: "2025-10-01", ticketCount: 2 }),
      record({ id: "p2", season: "2025-26", tierName: "早割", saleDate: "2025-10-02", ticketCount: 2 }),
      record({ id: "p3", season: "2025-26", tierName: "通常", saleDate: "2025-10-03", priceYen: 80, ticketCount: 4 }),
    ];
    const latest = [
      record({ id: "l1", tierName: "早割", saleDate: "2026-10-01", ticketCount: 3 }),
      record({ id: "l2", tierName: "通常", saleDate: "2026-10-03", priceYen: 80, ticketCount: 5 }),
    ];
    expect(verifyProjection([...previous, ...latest])).toEqual({
      latestSeason: "2026-27", previousSeason: "2025-26", actual: { totalCount: 8, salesYen: 700 },
      byDay: { countDifferencePercent: 0, salesDifferencePercent: 2.857142857142857 },
      byTier: { countDifferencePercent: 0, salesDifferencePercent: 2.857142857142857 },
    });
  });

  it("predicts zero for a latest tier absent from the previous season", () => {
    const records = [
      record({ id: "previous", season: "2025-26", tierName: "通常", saleDate: "2025-10-01", priceYen: 80, ticketCount: 2 }),
      record({ id: "latest", tierName: "早割", saleDate: "2026-10-01", ticketCount: 3 }),
    ];
    expect(verifyProjection(records)?.byTier).toEqual({ countDifferencePercent: -100, salesDifferencePercent: -100 });
  });

  it("returns null when fewer than two seasons are present", () => expect(verifyProjection(cappedRecords)).toBeNull());

  it.each(["latest", "previous"] as const)("returns null when the %s season has tiers sharing a first sale date", (sharedSeason) => {
    const previous = [
      record({ id: "p-adult", season: "2025-26", tierName: "大人", saleDate: sharedSeason === "previous" ? "2025-10-01" : "2025-10-01", ticketCount: 2 }),
      record({ id: "p-child", season: "2025-26", tierName: "子供", saleDate: sharedSeason === "previous" ? "2025-10-01" : "2025-10-02", ticketCount: 1 }),
    ];
    const latest = [
      record({ id: "l-adult", tierName: "大人", saleDate: "2026-10-01", ticketCount: 2 }),
      record({ id: "l-child", tierName: "子供", saleDate: sharedSeason === "latest" ? "2026-10-01" : "2026-10-02", ticketCount: 1 }),
    ];

    expect(verifyProjection([...previous, ...latest])).toBeNull();
  });

  it("partitions a tier window before the next tier starts in both projection modes", () => {
    const records = [
      record({ id: "a-1", tierName: "A", saleDate: "2026-10-01", priceYen: 100, ticketCount: 10, quantityLimit: 100 }),
      record({ id: "a-2", tierName: "A", saleDate: "2026-10-02", priceYen: 100, ticketCount: 10, quantityLimit: 100 }),
      record({ id: "b-1", tierName: "B", saleDate: "2026-10-03", priceYen: 80, ticketCount: 10, quantityLimit: 100 }),
      record({ id: "b-2", tierName: "B", saleDate: "2026-10-04", priceYen: 80, ticketCount: 10, quantityLimit: 100 }),
    ];
    const starts = { A: "2026-10-01", B: "2026-10-03" };

    expect(projectByDayOutcome(records, starts)).toEqual({ soldOutDate: null, totalCount: 40, salesYen: 3600 });
    expect(projectByTierOutcome(records, starts)).toEqual({ soldOutDate: null, totalCount: 40, salesYen: 3600 });
  });

  it("exposes remaining cap, tier daily units, and cumulative units in the sales outcome", () => {
    const records = [
      record({ id: "one", tierName: "A", saleDate: "2026-10-01", ticketCount: 2, quantityLimit: 5 }),
      record({ id: "two", tierName: "A", saleDate: "2026-10-02", ticketCount: 1, quantityLimit: 5 }),
      record({ id: "three", tierName: "A", saleDate: "2026-10-03", ticketCount: 3, quantityLimit: 5 }),
    ];

    expect(recordedSalesOutcome(records) as unknown).toEqual(expect.objectContaining({
      remainingUnits: 0,
      unitsPerDayByTier: { A: 2 },
      cumulativeUnitsSold: [2, 3, 5],
    }));
  });
});
