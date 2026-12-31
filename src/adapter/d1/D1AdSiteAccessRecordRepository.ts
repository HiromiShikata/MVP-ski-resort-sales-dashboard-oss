import type { AdSiteAccessRecord, AdSiteAccessRecordRepository } from "../../domain/ad-site-access/ad-site-access";

type AdSiteAccessRow = {
  id: string;
  facility_id: string;
  record_date: string;
  channel: "google" | "yahoo" | "meta" | "line" | "flyer" | "organic";
  ad_cost_yen: number | null;
  impression_count: number | null;
  click_count: number | null;
  site_session_count: number;
  advance_purchase_count: number | null;
  created_at: string;
  updated_at: string;
};

const selectColumns = "id, facility_id, record_date, channel, ad_cost_yen, impression_count, click_count, site_session_count, advance_purchase_count, created_at, updated_at";

function toRecord(row: AdSiteAccessRow): AdSiteAccessRecord {
  return {
    id: row.id,
    facilityId: row.facility_id,
    recordDate: row.record_date,
    channel: row.channel,
    adCostYen: row.ad_cost_yen,
    impressionCount: row.impression_count,
    clickCount: row.click_count,
    siteSessionCount: row.site_session_count,
    advancePurchaseCount: row.advance_purchase_count,
    createdAtIso: row.created_at,
    updatedAtIso: row.updated_at,
  };
}

export class D1AdSiteAccessRecordRepository implements AdSiteAccessRecordRepository {
  constructor(private readonly database: D1Database) {}

  async upsert(record: AdSiteAccessRecord): Promise<void> {
    await this.database.prepare("INSERT INTO ad_site_access_channel_record (id, facility_id, record_date, channel, ad_cost_yen, impression_count, click_count, site_session_count, advance_purchase_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(facility_id, record_date, channel) DO UPDATE SET ad_cost_yen = excluded.ad_cost_yen, impression_count = excluded.impression_count, click_count = excluded.click_count, site_session_count = excluded.site_session_count, advance_purchase_count = excluded.advance_purchase_count, updated_at = excluded.updated_at").bind(record.id, record.facilityId, record.recordDate, record.channel, record.adCostYen, record.impressionCount, record.clickCount, record.siteSessionCount, record.advancePurchaseCount ?? null, record.createdAtIso, record.updatedAtIso).run();
  }

  async findByFacilityId(facilityId: string): Promise<AdSiteAccessRecord[]> {
    const result = await this.database
      .prepare(`SELECT ${selectColumns} FROM ad_site_access_channel_record WHERE facility_id = ? ORDER BY record_date ASC`)
      .bind(facilityId)
      .all<AdSiteAccessRow>();
    return result.results.map(toRecord);
  }
}
