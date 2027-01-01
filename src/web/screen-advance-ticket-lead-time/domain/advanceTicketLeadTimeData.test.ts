import { describe, expect, it } from "vitest";
import { buildAdvanceTicketLeadTimeData, currentCumulativeTickets, formatYearOverYearPercent } from "./advanceTicketLeadTimeData";

const today = "2026-12-31";
const tickets = [
  { id: "ticket-1", facilityId: "facility-a", purchaseDate: "2026-12-01", usageDate: "2026-12-10", ticketType: "full_day", ticketCount: 2, amountYen: 20_000 },
  { id: "ticket-2", facilityId: "facility-a", purchaseDate: "2026-12-08", usageDate: "2026-12-10", ticketType: "half_day", ticketCount: 3, amountYen: 15_000 },
  { id: "ticket-3", facilityId: "facility-a", purchaseDate: "2026-12-10", usageDate: "2026-12-10", ticketType: "full_day", ticketCount: 1, amountYen: 10_000 },
  { id: "ticket-4", facilityId: "facility-a", purchaseDate: "2025-12-01", usageDate: "2025-12-10", ticketType: "full_day", ticketCount: 4, amountYen: 40_000 },
  { id: "ticket-5", facilityId: "facility-a", purchaseDate: "2026-12-28", usageDate: "2027-01-05", ticketType: "full_day", ticketCount: 5, amountYen: 50_000 },
  { id: "ticket-6", facilityId: "facility-b", purchaseDate: "2026-12-01", usageDate: "2026-12-10", ticketType: "full_day", ticketCount: 9, amountYen: 90_000 },
];

describe("buildAdvanceTicketLeadTimeData", () => {
  it("counts the current season from usage date with the lead time as the plain day difference, including a ticket used after the new year", () => {
    const data = buildAdvanceTicketLeadTimeData("facility-a", 30, tickets, today);

    expect(data.buckets.map((bucket) => bucket.label)).toEqual(["8日以上前", "3〜7日前", "0〜2日前"]);
    expect(data.buckets.map((bucket) => bucket.sharePercent)).toEqual([64, 0, 36]);
  });

  it("places a ticket bought 2 days before use in the 0-2 day bucket", () => {
    const data = buildAdvanceTicketLeadTimeData("facility-a", 30, [
      { facilityId: "facility-a", purchaseDate: "2026-12-08", usageDate: "2026-12-10", ticketCount: 1 },
    ], today);

    expect(data.buckets.map((bucket) => bucket.sharePercent)).toEqual([0, 0, 100]);
  });

  it("draws cumulative counts by days from the season start and compares today with last season's same date", () => {
    const data = buildAdvanceTicketLeadTimeData("facility-a", 30, tickets, today);
    const dayPoint = (day: number) => data.cumulative[day];

    expect(data.cumulative).toHaveLength(365);
    expect(dayPoint(0)?.label).toBe("7/1");
    expect(dayPoint(153)).toMatchObject({ daysFromSeasonStart: 153, thisSeasonTickets: 2, lastSeasonTickets: 4 });
    expect(dayPoint(160)?.thisSeasonTickets).toBe(5);
    expect(dayPoint(183)).toMatchObject({ thisSeasonTickets: 11, lastSeasonTickets: 4 });
    expect(dayPoint(184)?.thisSeasonTickets).toBeNull();
    expect(data.yearOverYearPercent).toBe(175);
    expect(data.isBelowLastSeason).toBe(false);
  });

  it("uses the longer season length for the cumulative points", () => {
    const regularSeasons = buildAdvanceTicketLeadTimeData("facility-a", 30, [], "2026-12-31");
    const seasonWithLeapDay = buildAdvanceTicketLeadTimeData("facility-a", 30, [], "2024-12-31");

    expect(regularSeasons.cumulative).toHaveLength(365);
    expect(seasonWithLeapDay.cumulative).toHaveLength(366);
  });

  it("reports below-last-season when today's cumulative count is under last season's", () => {
    const data = buildAdvanceTicketLeadTimeData("facility-a", 30, [
      { facilityId: "facility-a", purchaseDate: "2025-12-01", usageDate: "2025-12-10", ticketCount: 10 },
      { facilityId: "facility-a", purchaseDate: "2026-12-01", usageDate: "2026-12-10", ticketCount: 4 },
    ], today);

    expect(data.yearOverYearPercent).toBe(-60);
    expect(data.isBelowLastSeason).toBe(true);
  });

  it("returns null calculated values when no tickets exist", () => {
    const data = buildAdvanceTicketLeadTimeData("facility-a", 30, [], today);

    expect(data.buckets.every((bucket) => bucket.sharePercent === null)).toBe(true);
    expect(data.cumulative.every((point) => point.thisSeasonTickets === null && point.lastSeasonTickets === null)).toBe(true);
    expect(data.yearOverYearPercent).toBeNull();
    expect(data.isBelowLastSeason).toBe(false);
  });

  it("returns a null year-over-year value when the current season has no tickets", () => {
    const data = buildAdvanceTicketLeadTimeData("facility-a", 30, [
      { facilityId: "facility-a", purchaseDate: "2025-12-01", usageDate: "2025-12-10", ticketCount: 4 },
    ], today);

    expect(data.cumulative.every((point) => point.thisSeasonTickets === null)).toBe(true);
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

describe("currentCumulativeTickets", () => {
  it.each([
    {
      name: "takes both seasons at the latest current-season point",
      cumulative: [
        { daysFromSeasonStart: 0, label: "7/1", thisSeasonTickets: 1, lastSeasonTickets: 1 },
        { daysFromSeasonStart: 1, label: "7/2", thisSeasonTickets: 3, lastSeasonTickets: 2 },
        { daysFromSeasonStart: 2, label: "7/3", thisSeasonTickets: null, lastSeasonTickets: 5 },
      ],
      expected: { thisSeasonTickets: 3, lastSeasonTickets: 2 },
    },
    {
      name: "gives null when the current season has no point",
      cumulative: [{ daysFromSeasonStart: 0, label: "7/1", thisSeasonTickets: null, lastSeasonTickets: 1 }],
      expected: { thisSeasonTickets: null, lastSeasonTickets: null },
    },
  ])("$name", ({ cumulative, expected }) => {
    expect(currentCumulativeTickets(cumulative)).toEqual(expected);
  });
});
