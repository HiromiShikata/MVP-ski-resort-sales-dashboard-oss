import { salesCategories, type FacilityComparison, type FacilityComparisonRow, type FacilityId, type SalesManYenByCategory } from "../../domain/facility-comparison";

type RegisteredSales = { date: string; facilityId: string; category: string; salesYen: number; visitorCount: number | null };
type RegisteredFacility = { id: FacilityId; name: string };
export type RegisteredAdvanceTicket = { facilityId: string; usageDate: string; amountYen: number };

const DAY_MS = 86_400_000;
/** Year-over-year compares the same weekdays, so the prior window is shifted by 364 days. */
const PRIOR_YEAR_SHIFT_DAYS = 364;

function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function isInWindow<T extends { date?: string; usageDate?: string }>(value: T, startDate: string, endDate: string, key: "date" | "usageDate"): boolean {
  const date = key === "date" ? value.date : value.usageDate;
  return date !== undefined && date >= startDate && date <= endDate;
}

function sumYen(records: readonly RegisteredSales[]): number {
  return records.reduce((sum, record) => sum + record.salesYen, 0);
}

function roundedPercent(numerator: number, denominator: number): number | null {
  return denominator > 0 ? Math.round((numerator / denominator) * 100) : null;
}

function facilityComparisonRowCreate(
  facilityId: FacilityId,
  facilityName: string,
  selectedFacilityId: string,
  periodStart: string,
  periodEnd: string,
  registeredSales: readonly RegisteredSales[],
  registeredAdvanceTickets: readonly RegisteredAdvanceTicket[],
  advanceTicketUnavailable: boolean,
): FacilityComparisonRow {
  const facilityRecords = registeredSales.filter((record) => record.facilityId === facilityId);
  const periodRecords = facilityRecords.filter((record) => isInWindow(record, periodStart, periodEnd, "date"));
  const priorRecords = facilityRecords.filter((record) => isInWindow(record, shiftDate(periodStart, -PRIOR_YEAR_SHIFT_DAYS), shiftDate(periodEnd, -PRIOR_YEAR_SHIFT_DAYS), "date"));
  const periodSalesYen = sumYen(periodRecords);
  const priorSalesYen = sumYen(priorRecords);
  const salesManYen = periodRecords.length === 0 ? null : Math.round(periodSalesYen / 10000);
  const salesManYenByCategory = Object.fromEntries(
    salesCategories.map((category) => {
      const categoryCode = category.id.replace(/([A-Z])/g, "_$1").toLowerCase();
      const categoryRecords = periodRecords.filter((record) => record.category === category.id || record.category === categoryCode);
      return [category.id, categoryRecords.length === 0 ? null : Math.round(categoryRecords.reduce((sum, record) => sum + record.salesYen, 0) / 10000)];
    }),
  ) as SalesManYenByCategory;
  const visitorRecords = periodRecords.filter((record) => record.visitorCount !== null);
  const periodTicketYen = registeredAdvanceTickets
    .filter((ticket) => ticket.facilityId === facilityId && isInWindow(ticket, periodStart, periodEnd, "usageDate"))
    .reduce((sum, ticket) => sum + ticket.amountYen, 0);
  return {
    facilityId,
    facilityName,
    salesManYen,
    salesManYenByCategory,
    yoyPercent: periodRecords.length === 0 || priorRecords.length === 0 ? null : roundedPercent(periodSalesYen - priorSalesYen, priorSalesYen),
    advanceTicketRatioPercent: periodRecords.length === 0 || advanceTicketUnavailable ? null : roundedPercent(periodTicketYen, periodSalesYen),
    visitorCount: visitorRecords.length === 0 ? null : visitorRecords.reduce((sum, record) => sum + (record.visitorCount ?? 0), 0),
    isSelected: facilityId === selectedFacilityId,
  };
}

function averageOf(values: readonly (number | null)[]): number | null {
  const present = values.filter((value): value is number => value !== null);
  return present.length === 0 ? null : Math.round(present.reduce((sum, value) => sum + value, 0) / present.length);
}

export function facilityComparisonAggregate(
  selectedFacilityId: string,
  periodDays: number,
  registeredSales: readonly RegisteredSales[] = [],
  registeredFacilities?: readonly RegisteredFacility[],
  registeredAdvanceTickets: readonly RegisteredAdvanceTicket[] = [],
  advanceTicketUnavailableFacilityIds: readonly string[] = [],
): FacilityComparison {
  const periodEnd = registeredSales.reduce<string | null>((latest, record) => (latest === null || record.date > latest ? record.date : latest), null);
  const periodStart = periodEnd === null ? "" : shiftDate(periodEnd, -Math.max(periodDays - 1, 0));
  const facilities = registeredFacilities ?? [...new Set(registeredSales.map((record) => record.facilityId))].map((facilityId) => ({ id: facilityId, name: facilityId }));
  const rows = periodEnd === null
    ? facilities.map((facility) => facilityComparisonRowCreate(facility.id, facility.name, selectedFacilityId, "", "", [], [], false))
    : facilities.map((facility) => facilityComparisonRowCreate(facility.id, facility.name, selectedFacilityId, periodStart, periodEnd, registeredSales, registeredAdvanceTickets, advanceTicketUnavailableFacilityIds.includes(facility.id)));
  const salesManYenByCategory = Object.fromEntries(
    salesCategories.map((category) => {
      const values = rows.map((row) => row.salesManYenByCategory[category.id]).filter((value): value is number => value !== null);
      return [category.id, values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0)];
    }),
  ) as SalesManYenByCategory;
  const salesValues = rows.map((row) => row.salesManYen).filter((value): value is number => value !== null);
  const visitorValues = rows.map((row) => row.visitorCount).filter((value): value is number => value !== null);
  return {
    periodDays,
    rows,
    summary: {
      salesManYen: salesValues.length === 0 ? null : salesValues.reduce((sum, value) => sum + value, 0),
      salesManYenByCategory,
      yoyAveragePercent: averageOf(rows.map((row) => row.yoyPercent)),
      advanceTicketRatioAveragePercent: averageOf(rows.map((row) => row.advanceTicketRatioPercent)),
      visitorCount: visitorValues.length === 0 ? null : visitorValues.reduce((sum, value) => sum + value, 0),
    },
  };
}
