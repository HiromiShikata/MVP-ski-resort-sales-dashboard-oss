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
  created_at: string;
  updated_at: string;
};

const selectColumns = "id, facility_id, record_date, channel, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at";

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
    createdAtIso: row.created_at,
    updatedAtIso: row.updated_at,
  };
}

export class D1AdSiteAccessRecordRepository implements AdSiteAccessRecordRepository {
  constructor(private readonly database: D1Database) {}
  private legacyMode = false;

  private async hasChannelTable(): Promise<boolean> {
    const result = await this.database.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all<{ name: string }>();
    return result.results.some((row) => row.name === "ad_site_access_channel_record");
  }

  async upsert(record: AdSiteAccessRecord): Promise<void> {
    if (record.channel !== undefined) {
      await this.database.prepare("INSERT INTO ad_site_access_channel_record (id, facility_id, record_date, channel, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(facility_id, record_date, channel) DO UPDATE SET ad_cost_yen = excluded.ad_cost_yen, impression_count = excluded.impression_count, click_count = excluded.click_count, site_session_count = excluded.site_session_count, updated_at = excluded.updated_at").bind(record.id, record.facilityId, record.recordDate, record.channel, record.adCostYen, record.impressionCount, record.clickCount, record.siteSessionCount, record.createdAtIso, record.updatedAtIso).run();
      return;
    }
    this.legacyMode = true;
    await this.database.prepare("INSERT INTO ad_site_access_record (id, facility_id, record_date, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(facility_id, record_date) DO UPDATE SET ad_cost_yen = excluded.ad_cost_yen, impression_count = excluded.impression_count, click_count = excluded.click_count, site_session_count = excluded.site_session_count, updated_at = excluded.updated_at").bind(record.id, record.facilityId, record.recordDate, record.adCostYen, record.impressionCount, record.clickCount, record.siteSessionCount, record.createdAtIso, record.updatedAtIso).run();
  }

  async findByFacilityId(facilityId: string): Promise<AdSiteAccessRecord[]> {
    const table = !this.legacyMode ? "ad_site_access_channel_record" : "ad_site_access_record";
    const columns = table === "ad_site_access_channel_record" ? selectColumns : "id, facility_id, record_date, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at";
    const result = await this.database
      .prepare(`SELECT ${columns} FROM ${table} WHERE facility_id = ? ORDER BY record_date ASC`)
      .bind(facilityId)
      .all<AdSiteAccessRow>();
    return result.results.map((row) => {
      const record = toRecord({ ...row, channel: row.channel ?? "google" });
      if (table === "ad_site_access_channel_record") return record;
      const legacyRecord = { ...record } as Omit<AdSiteAccessRecord, "channel"> & { channel?: AdSiteAccessRecord["channel"] };
      delete legacyRecord.channel;
      return legacyRecord as AdSiteAccessRecord;
    });
  }
}
