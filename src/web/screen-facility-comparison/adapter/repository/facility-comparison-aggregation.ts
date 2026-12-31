import { salesCategories, type FacilityComparison, type FacilityComparisonRow, type FacilityId, type SalesManYenByCategory } from "../../domain/facility-comparison";

type RegisteredSales = { date: string; facilityId: string; category: string; salesYen: number; visitorCount: number | null };
type RegisteredFacility = { id: FacilityId; name: string };

function recordsInPeriod(records: readonly RegisteredSales[], periodDays: number): readonly RegisteredSales[] {
  if (records.length === 0) return records;
  const endDate = Math.max(...records.map((record) => Date.parse(`${record.date}T00:00:00Z`)));
  const startDate = endDate - Math.max(periodDays - 1, 0) * 86_400_000;
  return records.filter((record) => {
    const date = Date.parse(`${record.date}T00:00:00Z`);
    return date >= startDate && date <= endDate;
  });
}

function facilityComparisonRowCreate(
  facilityId: FacilityId,
  facilityName: string,
  selectedFacilityId: string,
  registeredSales: readonly RegisteredSales[],
): FacilityComparisonRow {
  const facilityRecords = registeredSales.filter((record) => record.facilityId === facilityId);
  const salesManYen = facilityRecords.length === 0 ? null : Math.round(facilityRecords.reduce((sum, record) => sum + record.salesYen, 0) / 10000);
  const salesManYenByCategory = Object.fromEntries(
    salesCategories.map((category) => {
      const categoryCode = category.id.replace(/([A-Z])/g, "_$1").toLowerCase();
      const categoryRecords = facilityRecords.filter((record) => record.category === category.id || record.category === categoryCode);
      return [category.id, categoryRecords.length === 0 ? null : Math.round(categoryRecords.reduce((sum, record) => sum + record.salesYen, 0) / 10000)];
    }),
  ) as SalesManYenByCategory;
  const visitorRecords = facilityRecords.filter((record) => record.visitorCount !== null);
  return {
    facilityId,
    facilityName,
    salesManYen,
    salesManYenByCategory,
    yoyPercent: null,
    advanceTicketRatioPercent: null,
    visitorCount: visitorRecords.length === 0 ? null : visitorRecords.reduce((sum, record) => sum + (record.visitorCount ?? 0), 0),
    isSelected: facilityId === selectedFacilityId,
  };
}

export function facilityComparisonAggregate(
  selectedFacilityId: string,
  periodDays: number,
  registeredSales: readonly RegisteredSales[] = [],
  registeredFacilities?: readonly RegisteredFacility[],
): FacilityComparison {
  const periodRecords = recordsInPeriod(registeredSales, periodDays);
  const facilities = registeredFacilities ?? [...new Set(registeredSales.map((record) => record.facilityId))].map((facilityId) => ({ id: facilityId, name: facilityId }));
  const rows = facilities.map((facility) => facilityComparisonRowCreate(facility.id, facility.name, selectedFacilityId, periodRecords));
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
      yoyAveragePercent: null,
      advanceTicketRatioAveragePercent: null,
      visitorCount: visitorValues.length === 0 ? null : visitorValues.reduce((sum, value) => sum + value, 0),
    },
  };
}
