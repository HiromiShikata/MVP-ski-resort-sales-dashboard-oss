import type { DailySales } from "./forecast-sales-by-day";
import { japaneseBusinessDate } from "../../../shared/business-date";

export type SalesRecord = { date: string; facilityId: string; category: string; salesYen: number };

export type SalesHistory = { days: DailySales[]; source: "api" };

export function sumSalesByDate(records: SalesRecord[]): DailySales[] {
  const totals = new Map<string, number>();
  for (const record of records) totals.set(record.date, (totals.get(record.date) ?? 0) + record.salesYen);
  return [...totals.entries()].map(([date, salesYen]) => ({ date, salesYen })).sort((a, b) => a.date.localeCompare(b.date));
}

export function yesterdayIsoDate(now: Date): string {
  return japaneseBusinessDate(now, -1);
}
