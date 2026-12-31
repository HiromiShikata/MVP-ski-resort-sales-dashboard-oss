import type { SalesRecord, SalesRecordRepository, UpsertSalesRecordsOutcome } from "../../domain/sales-record/sales-record";

export class InMemorySalesRecordRepository implements SalesRecordRepository {
  private readonly recordsByKey = new Map<string, SalesRecord>();

  async upsertAll(records: SalesRecord[]): Promise<UpsertSalesRecordsOutcome> {
    for (const record of records) {
      const key = `${record.facilityId}|${record.date}|${record.category}`;
      const existing = this.recordsByKey.get(key);
      this.recordsByKey.set(key, existing ? { ...record, id: existing.id } : record);
    }
    return { kind: "saved" };
  }

  async findByFacilityId(facilityId: string): Promise<SalesRecord[]> {
    return [...this.recordsByKey.values()]
      .filter((record) => record.facilityId === facilityId)
      .sort((left, right) => right.date.localeCompare(left.date) || left.category.localeCompare(right.category));
  }

  async existsForFacilityIds(facilityIds: string[]): Promise<boolean> {
    const facilityIdSet = new Set(facilityIds);
    return [...this.recordsByKey.values()].some((record) => facilityIdSet.has(record.facilityId));
  }
}
