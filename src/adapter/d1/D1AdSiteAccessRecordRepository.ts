import type { AdSiteAccessRecord, AdSiteAccessRecordRepository } from "../../domain/ad-site-access/ad-site-access";

type AdSiteAccessRow = {
  id: string;
  facility_id: string;
  record_date: string;
  ad_cost_yen: number;
  impression_count: number;
  click_count: number;
  site_session_count: number;
  created_at: string;
  updated_at: string;
};

const selectColumns = "id, facility_id, record_date, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at";

function toRecord(row: AdSiteAccessRow): AdSiteAccessRecord {
  return {
    id: row.id,
    facilityId: row.facility_id,
    recordDate: row.record_date,
    adCostYen: row.ad_cost_yen,
    impressionCount: row.impression_count,
    clickCount: row.click_count,
    siteSessionCount: row.site_session_count,
    createdAtIso: row.created_at,
    updatedAtIso: row.updated_at,
  };
}

export class D1AdSiteAccessRecordRepository implements AdSiteAccessRecordRepository {
  constructor(private readonly database: D1Database) {}

  /** Replaces the figures for the same facility and date; the original id and creation time are kept. */
  async upsert(record: AdSiteAccessRecord): Promise<void> {
    await this.database
      .prepare(
        `INSERT INTO ad_site_access_record (id, facility_id, record_date, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(facility_id, record_date) DO UPDATE SET
           ad_cost_yen = excluded.ad_cost_yen,
           impression_count = excluded.impression_count,
           click_count = excluded.click_count,
           site_session_count = excluded.site_session_count,
           updated_at = excluded.updated_at`,
      )
      .bind(record.id, record.facilityId, record.recordDate, record.adCostYen, record.impressionCount, record.clickCount, record.siteSessionCount, record.createdAtIso, record.updatedAtIso)
      .run();
  }

  async findByFacilityId(facilityId: string): Promise<AdSiteAccessRecord[]> {
    const result = await this.database
      .prepare(`SELECT ${selectColumns} FROM ad_site_access_record WHERE facility_id = ? ORDER BY record_date ASC`)
      .bind(facilityId)
      .all<AdSiteAccessRow>();
    return result.results.map(toRecord);
  }
}
