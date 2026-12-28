export type DailySalesTotal = { date: string; salesYen: number };

export type ForecastDay = {
  date: string;
  expectedYen: number | null;
  lowYen: number | null;
  highYen: number | null;
};
export type ForecastAdvanceTicket = { usageDate: string; ticketCount: number; amountYen: number };

/** Days of history used to estimate a weekday's typical sales. */
export const forecastHistoryDays = 28;
/** Fewer same-weekday observations than this give no forecast. */
export const minimumWeekdaySamples = 3;
/** z-value of the 80% interval under a normal approximation. */
const intervalZ = 1.2816;

function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Estimates each target date from the registered daily totals of the same weekday in the trailing history window.
 * The expected value is the mean; the range is an 80% interval from the sample standard deviation. A date with fewer
 * than minimumWeekdaySamples observations gets null values rather than a guess.
 */
export function forecastDays(history: readonly DailySalesTotal[], targetDates: readonly string[], advanceTickets: readonly ForecastAdvanceTicket[] = []): ForecastDay[] {
  if (history.length === 0) return targetDates.map((date) => ({ date, expectedYen: null, lowYen: null, highYen: null }));
  const latest = history.reduce((max, entry) => (entry.date > max ? entry.date : max), history[0].date);
  const windowStart = addDays(latest, -(forecastHistoryDays - 1));
  const inWindow = history.filter((entry) => entry.date >= windowStart && entry.date <= latest);
  return targetDates.map((date) => {
    const samples = inWindow.filter((entry) => weekdayOf(entry.date) === weekdayOf(date)).map((entry) => entry.salesYen);
    if (samples.length < minimumWeekdaySamples) return { date, expectedYen: null, lowYen: null, highYen: null };
    const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
    const variance = samples.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (samples.length - 1);
    const spread = intervalZ * Math.sqrt(variance);
    const ticketSales = advanceTickets.filter((ticket) => ticket.usageDate === date).reduce((sum, ticket) => sum + ticket.amountYen, 0);
    const adjustedMean = ticketSales > 0 ? mean + ticketSales : mean;
    return {
      date,
      expectedYen: Math.round(adjustedMean),
      lowYen: Math.max(0, Math.round(adjustedMean - spread)),
      highYen: Math.round(adjustedMean + spread),
    };
  });
}

export function nextDates(fromDate: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => addDays(fromDate, index + 1));
}
