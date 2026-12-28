export type LeadTimeBucketKey = "8-plus-days" | "3-7-days" | "0-2-days";
export type LeadTimeBucket = { key: LeadTimeBucketKey; label: string; sharePercent: number | null };
export type CumulativeAdvanceSalesPoint = { daysBeforeOpening: number; label: string; thisSeasonTickets: number | null; lastSeasonTickets: number | null };
export type AdvanceTicketLeadTimeData = { buckets: readonly LeadTimeBucket[]; cumulative: readonly CumulativeAdvanceSalesPoint[]; yearOverYearPercent: number | null; isBelowLastSeason: boolean };
type AdvanceTicket = { facilityId: string; purchaseDate: string; usageDate: string; ticketCount: number };

const bucketDefinitions = [
  { key: "8-plus-days" as const, label: "8日以上前" },
  { key: "3-7-days" as const, label: "3〜7日前" },
  { key: "0-2-days" as const, label: "0〜2日前" },
];

function dayDifference(later: string, earlier: string): number {
  return Math.round((Date.parse(`${later}T00:00:00Z`) - Date.parse(`${earlier}T00:00:00Z`)) / 86400000) + 1;
}

export function buildAdvanceTicketLeadTimeData(facilityId: string, _periodDays: number, records: readonly AdvanceTicket[] = []): AdvanceTicketLeadTimeData {
  const tickets = records.filter((record) => record.facilityId === facilityId);
  const latestTicketYear = tickets.length === 0 ? null : Math.max(...tickets.map((record) => Number(record.usageDate.slice(0, 4))));
  const currentTickets = latestTicketYear === null ? [] : tickets.filter((record) => Number(record.usageDate.slice(0, 4)) === latestTicketYear && Number(record.purchaseDate.slice(0, 4)) === latestTicketYear);
  const quantities = bucketDefinitions.map((definition) => currentTickets.filter((record) => {
    const leadTime = dayDifference(record.usageDate, record.purchaseDate);
    return definition.key === "8-plus-days" ? leadTime >= 8 : definition.key === "3-7-days" ? leadTime >= 3 && leadTime <= 7 : leadTime >= 0 && leadTime <= 2;
  }).reduce((sum, record) => sum + record.ticketCount, 0));
  const total = quantities.reduce((sum, value) => sum + value, 0);
  const buckets = bucketDefinitions.map((definition, index) => ({ ...definition, sharePercent: total === 0 ? null : Math.round((quantities[index] / total) * 100) }));
  const latestYear = latestTicketYear;
  const thisSeasonTickets = latestYear === null ? null : tickets.filter((record) => Number(record.usageDate.slice(0, 4)) === latestYear).reduce((sum, record) => sum + record.ticketCount, 0);
  const lastSeasonTickets = latestYear === null ? null : tickets.filter((record) => Number(record.usageDate.slice(0, 4)) === latestYear - 1).reduce((sum, record) => sum + record.ticketCount, 0);
  const cumulative = [{ daysBeforeOpening: 0, label: "利用日", thisSeasonTickets, lastSeasonTickets }];
  const yearOverYearPercent = thisSeasonTickets !== null && lastSeasonTickets !== null && lastSeasonTickets > 0 ? Math.round(((thisSeasonTickets - lastSeasonTickets) / lastSeasonTickets) * 100) : null;
  return { buckets, cumulative, yearOverYearPercent, isBelowLastSeason: thisSeasonTickets !== null && lastSeasonTickets !== null && thisSeasonTickets < lastSeasonTickets };
}

export const formatYearOverYearPercent = (percent: number): string => percent < 0 ? `−${Math.abs(percent)}%` : `＋${percent}%`;
