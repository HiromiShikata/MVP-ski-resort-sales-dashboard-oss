import { describe, expect, it } from "vitest";
import { forecastDays, nextDates, type DailySalesTotal } from "./sales-forecast";

function weeklyHistory(weekdaySales: number[], weeks: number, latestDate: string): DailySalesTotal[] {
  const latest = Date.parse(`${latestDate}T00:00:00Z`);
  const history: DailySalesTotal[] = [];
  for (let offset = 0; offset < weeks * 7; offset += 1) {
    const day = new Date(latest - offset * 24 * 60 * 60 * 1000);
    history.push({ date: day.toISOString().slice(0, 10), salesYen: weekdaySales[day.getUTCDay()] });
  }
  return history;
}

describe("forecastDays", () => {
  it("uses the same-weekday mean with a zero-width range when every sample is equal", () => {
    const sales = [100, 200, 300, 400, 500, 600, 700];
    const history = weeklyHistory(sales, 4, "2026-12-19");
    const days = forecastDays(history, ["2026-12-20"]);

    expect(days).toEqual([{ date: "2026-12-20", expectedYen: 100, lowYen: 100, highYen: 100 }]);
  });

  it.each([
    { name: "no history gives no forecast", history: [], target: "2026-12-20", expected: { expectedYen: null, lowYen: null, highYen: null } },
    {
      name: "fewer than three same-weekday samples gives no forecast",
      history: [
        { date: "2026-12-13", salesYen: 1000 },
        { date: "2026-12-06", salesYen: 2000 },
        { date: "2026-12-19", salesYen: 500 },
      ],
      target: "2026-12-20",
      expected: { expectedYen: null, lowYen: null, highYen: null },
    },
  ])("$name", ({ history, target, expected }) => {
    expect(forecastDays(history, [target])).toEqual([{ date: target, ...expected }]);
  });

  it("returns a mean and an 80% interval that never goes below zero", () => {
    const history: DailySalesTotal[] = [
      { date: "2026-12-13", salesYen: 100 },
      { date: "2026-12-06", salesYen: 1000 },
      { date: "2026-11-29", salesYen: 0 },
    ];
    const [day] = forecastDays(history, ["2026-12-20"]);

    expect(day.expectedYen).toBe(367);
    expect(day.lowYen).toBe(0);
    expect(day.highYen).toBeGreaterThan(day.expectedYen ?? 0);
  });

  it("ignores history outside the trailing window", () => {
    const history = [
      ...weeklyHistory([100, 100, 100, 100, 100, 100, 100], 4, "2026-12-19"),
      { date: "2026-10-04", salesYen: 999999 },
    ];

    expect(forecastDays(history, ["2026-12-20"])[0].expectedYen).toBe(100);
  });

  it("uses advance-ticket history to change the forecast for a date with tickets already sold", () => {
    const history = weeklyHistory([100, 200, 300, 400, 500, 600, 700], 4, "2026-12-19");
    const tickets = [
      { id: "ticket-1", facilityId: "facility-a", purchaseDate: "2026-12-18", usageDate: "2026-12-20", ticketType: "full_day", ticketCount: 10, amountYen: 100_000 },
    ];

    const withoutTickets = forecastDays(history, ["2026-12-20"]);
    const withTickets = Reflect.apply(forecastDays, null, [history, ["2026-12-20"], tickets]) as typeof withoutTickets;

    expect(withTickets[0].expectedYen).not.toBe(withoutTickets[0].expectedYen);
    expect(withTickets[0].lowYen).toBeLessThanOrEqual(withTickets[0].expectedYen ?? 0);
    expect(withTickets[0].highYen).toBeGreaterThanOrEqual(withTickets[0].expectedYen ?? 0);
  });

  it("leaves the forecast unchanged when there is no advance-ticket history", () => {
    const history = weeklyHistory([100, 200, 300, 400, 500, 600, 700], 4, "2026-12-19");
    const baseline = forecastDays(history, ["2026-12-20"]);
    const unchanged = Reflect.apply(forecastDays, null, [history, ["2026-12-20"], []]) as typeof baseline;

    expect(unchanged).toEqual(baseline);
  });
});

describe("nextDates", () => {
  it("returns the days after the given date", () => {
    expect(nextDates("2026-12-31", 2)).toEqual(["2027-01-01", "2027-01-02"]);
  });
});
