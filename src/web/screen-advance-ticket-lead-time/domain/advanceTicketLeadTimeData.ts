export type LeadTimeBucketKey = "8-plus-days" | "3-7-days" | "0-2-days";
export type LeadTimeBucket = { key: LeadTimeBucketKey; label: string; sharePercent: number | null };
export type CumulativeAdvanceSalesPoint = { daysFromSeasonStart: number; label: string; thisSeasonTickets: number | null; lastSeasonTickets: number | null };
export type AdvanceTicketLeadTimeData = { buckets: readonly LeadTimeBucket[]; cumulative: readonly CumulativeAdvanceSalesPoint[]; yearOverYearPercent: number | null; isBelowLastSeason: boolean };
type AdvanceTicket = { facilityId: string; purchaseDate: string; usageDate: string; ticketCount: number };

const DAY_MS = 86_400_000;
const JAPAN_OFFSET_MS = 9 * 3_600_000;
const bucketDefinitions = [
  { key: "8-plus-days" as const, label: "8日以上前" },
  { key: "3-7-days" as const, label: "3〜7日前" },
  { key: "0-2-days" as const, label: "0〜2日前" },
];

function seasonStartYear(date: string): number {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  return month >= 7 ? year : year - 1;
}

function seasonStartDate(startYear: number): string {
  return `${startYear}-07-01`;
}

function seasonLengthDays(startYear: number): number {
  return dayDifference(seasonStartDate(startYear + 1), seasonStartDate(startYear));
}

function dayDifference(later: string, earlier: string): number {
  return (Date.parse(`${later}T00:00:00Z`) - Date.parse(`${earlier}T00:00:00Z`)) / DAY_MS;
}

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function todayInJapan(nowMs: number): string {
  return new Date(nowMs + JAPAN_OFFSET_MS).toISOString().slice(0, 10);
}

function cumulativeTicketsBySeasonDay(tickets: readonly AdvanceTicket[], startYear: number): number[] | null {
  const seasonTickets = tickets.filter((record) => seasonStartYear(record.usageDate) === startYear);
  if (seasonTickets.length === 0) return null;
  const start = seasonStartDate(startYear);
  const perDay = new Array<number>(seasonLengthDays(startYear)).fill(0);
  for (const record of seasonTickets) {
    const day = Math.min(Math.max(dayDifference(record.purchaseDate, start), 0), perDay.length - 1);
    perDay[day] += record.ticketCount;
  }
  let running = 0;
  return perDay.map((count) => {
    running += count;
    return running;
  });
}

export function buildAdvanceTicketLeadTimeData(
  facilityId: string,
  _periodDays: number,
  records: readonly AdvanceTicket[] = [],
  today: string = todayInJapan(Date.now()),
): AdvanceTicketLeadTimeData {
  const tickets = records.filter((record) => record.facilityId === facilityId);
  const currentStartYear = seasonStartYear(today);
  const lastStartYear = currentStartYear - 1;
  const currentStart = seasonStartDate(currentStartYear);

  const currentTickets = tickets.filter((record) => seasonStartYear(record.usageDate) === currentStartYear);
  const quantities = bucketDefinitions.map((definition) => currentTickets.filter((record) => {
    const leadTime = dayDifference(record.usageDate, record.purchaseDate);
    return definition.key === "8-plus-days" ? leadTime >= 8 : definition.key === "3-7-days" ? leadTime >= 3 && leadTime <= 7 : leadTime >= 0 && leadTime <= 2;
  }).reduce((sum, record) => sum + record.ticketCount, 0));
  const total = quantities.reduce((sum, value) => sum + value, 0);
  const buckets = bucketDefinitions.map((definition, index) => ({ ...definition, sharePercent: total === 0 ? null : Math.round((quantities[index] / total) * 100) }));

  const todayIndex = dayDifference(today, currentStart);
  const thisSeasonRunning = cumulativeTicketsBySeasonDay(tickets, currentStartYear);
  const lastSeasonRunning = cumulativeTicketsBySeasonDay(tickets, lastStartYear);
  const thisSeasonSeries = thisSeasonRunning === null ? null : thisSeasonRunning.map((count, day) => (day <= todayIndex ? count : null));
  const currentSeasonLength = seasonLengthDays(currentStartYear);
  const lastSeasonLength = seasonLengthDays(lastStartYear);
  const seasonPointCount = Math.max(currentSeasonLength, lastSeasonLength);
  const lastSeasonSeries = lastSeasonRunning === null ? null : lastSeasonRunning.map((count, day) => (day < lastSeasonLength ? count : null));

  const lastSameDate = new Date(Date.UTC(Number(today.slice(0, 4)) - 1, Number(today.slice(5, 7)) - 1, Number(today.slice(8, 10)))).toISOString().slice(0, 10);
  const lastComparedIndex = dayDifference(lastSameDate, seasonStartDate(lastStartYear));
  const thisCumulative = thisSeasonSeries === null ? null : (thisSeasonSeries[todayIndex] ?? null);
  const lastCumulative = lastSeasonSeries === null ? null : (lastSeasonSeries[lastComparedIndex] ?? null);
  const yearOverYearPercent = thisCumulative !== null && lastCumulative !== null && lastCumulative > 0
    ? Math.round(((thisCumulative - lastCumulative) / lastCumulative) * 100)
    : null;

  const cumulative = Array.from({ length: seasonPointCount }, (_, day): CumulativeAdvanceSalesPoint => {
    const date = addDays(currentStart, day);
    return {
      daysFromSeasonStart: day,
      label: `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`,
      thisSeasonTickets: thisSeasonSeries?.[day] ?? null,
      lastSeasonTickets: lastSeasonSeries?.[day] ?? null,
    };
  });
  return {
    buckets,
    cumulative,
    yearOverYearPercent,
    isBelowLastSeason: thisCumulative !== null && lastCumulative !== null && thisCumulative < lastCumulative,
  };
}

export function currentCumulativeTickets(cumulative: readonly CumulativeAdvanceSalesPoint[]): { thisSeasonTickets: number | null; lastSeasonTickets: number | null } {
  const latest = cumulative.reduce<CumulativeAdvanceSalesPoint | null>((latestPoint, point) => point.thisSeasonTickets === null ? latestPoint : point, null);
  return { thisSeasonTickets: latest?.thisSeasonTickets ?? null, lastSeasonTickets: latest?.lastSeasonTickets ?? null };
}

export const formatYearOverYearPercent = (percent: number): string => percent < 0 ? `−${Math.abs(percent)}%` : `＋${percent}%`;
