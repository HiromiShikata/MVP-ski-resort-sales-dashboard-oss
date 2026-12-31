import type { SalesCategory, SalesRecord, SalesRecordRepository, UpsertSalesRecordsOutcome } from "../../domain/sales-record/sales-record";

type SalesRecordRow = {
  id: string;
  facility_id: string;
  sales_date: string;
  category: SalesCategory;
  sales_yen: number;
  visitor_count: number | null;
  created_at: string;
};

export class D1SalesRecordRepository implements SalesRecordRepository {
  constructor(private readonly database: D1Database) {}

  /** Rejects the whole batch unless every facility it references is registered in facilities. */
  async upsertAll(records: SalesRecord[]): Promise<UpsertSalesRecordsOutcome> {
    if (records.length === 0) return { kind: "saved" };
    const referencedFacilityIds = [...new Set(records.map((record) => record.facilityId))];
    const placeholders = referencedFacilityIds.map(() => "?").join(", ");
    const registered = await this.database
      .prepare(`SELECT id FROM facilities WHERE id IN (${placeholders})`)
      .bind(...referencedFacilityIds)
      .all<{ id: string }>();
    const registeredIds = new Set(registered.results.map((row) => row.id));
    const unregisteredFacilityIds = referencedFacilityIds.filter((facilityId) => !registeredIds.has(facilityId));
    if (unregisteredFacilityIds.length > 0) return { kind: "unregistered_facility", facilityIds: unregisteredFacilityIds };
    const statement = this.database.prepare(
      "INSERT INTO sales_record (id, facility_id, sales_date, category, sales_yen, visitor_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(facility_id, sales_date, category) DO UPDATE SET sales_yen = excluded.sales_yen, visitor_count = excluded.visitor_count, created_at = excluded.created_at",
    );
    await this.database.batch(
      records.map((record) =>
        statement.bind(
          record.id,
          record.facilityId,
          record.date,
          record.category,
          record.salesYen,
          record.visitorCount,
          record.createdAtIso,
        ),
      ),
    );
    return { kind: "saved" };
  }

  async findByFacilityId(facilityId: string): Promise<SalesRecord[]> {
    const result = await this.database
      .prepare(
        "SELECT id, facility_id, sales_date, category, sales_yen, visitor_count, created_at FROM sales_record WHERE facility_id = ? ORDER BY sales_date DESC, category ASC",
      )
      .bind(facilityId)
      .all<SalesRecordRow>();
    return result.results.map((row) => ({
      id: row.id,
      facilityId: row.facility_id,
      date: row.sales_date,
      category: row.category,
      salesYen: row.sales_yen,
      visitorCount: row.visitor_count,
      createdAtIso: row.created_at,
    }));
  }

  async existsForFacilityIds(facilityIds: string[]): Promise<boolean> {
    if (facilityIds.length === 0) return false;
    const row = await this.database
      .prepare("SELECT EXISTS(SELECT 1 FROM sales_record WHERE facility_id IN (SELECT value FROM json_each(?))) AS found")
      .bind(JSON.stringify(facilityIds))
      .first<{ found: number }>();
    return row?.found === 1;
  }
}
