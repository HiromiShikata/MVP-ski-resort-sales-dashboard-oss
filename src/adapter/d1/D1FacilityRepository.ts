import type { Facility, FacilityRepository, FacilityType } from "../../domain/facility/facility";

type FacilityRow = {
  id: string;
  tenant_id: string;
  name: string;
  facility_type: FacilityType;
  jma_area_code: string;
  created_at: string;
};

const selectColumns = "id, tenant_id, name, facility_type, jma_area_code, created_at";

function toFacility(row: FacilityRow): Facility {
  return { id: row.id, tenantId: row.tenant_id, name: row.name, facilityType: row.facility_type, jmaAreaCode: row.jma_area_code, createdAtIso: row.created_at };
}

export class D1FacilityRepository implements FacilityRepository {
  constructor(private readonly database: D1Database) {}

  async insert(facility: Facility): Promise<void> {
    await this.database
      .prepare("INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(facility.id, facility.tenantId ?? "", facility.name, facility.facilityType, facility.jmaAreaCode, facility.createdAtIso)
      .run();
  }

  async findById(facilityId: string): Promise<Facility | null> {
    const row = await this.database
      .prepare(`SELECT ${selectColumns} FROM facilities WHERE id = ?`)
      .bind(facilityId)
      .first<FacilityRow>();
    return row === null ? null : toFacility(row);
  }

  async findAll(): Promise<Facility[]> {
    const result = await this.database
      .prepare(`SELECT ${selectColumns} FROM facilities ORDER BY created_at ASC, id ASC`)
      .all<FacilityRow>();
    return result.results.map(toFacility);
  }

  async findExistingIds(facilityIds: string[]): Promise<string[]> {
    if (facilityIds.length === 0) return [];
    const placeholders = facilityIds.map(() => "?").join(", ");
    const result = await this.database
      .prepare(`SELECT id FROM facilities WHERE id IN (${placeholders})`)
      .bind(...facilityIds)
      .all<{ id: string }>();
    return result.results.map((row) => row.id);
  }
}
