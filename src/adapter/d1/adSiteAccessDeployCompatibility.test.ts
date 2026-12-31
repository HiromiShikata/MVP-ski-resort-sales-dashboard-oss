import type { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { D1AdSiteAccessRecordRepository } from "./D1AdSiteAccessRecordRepository";
import { openMigratedDatabase } from "./sqlite-d1-double";

const openDatabases: DatabaseSync[] = [];

afterEach(() => {
  for (const database of openDatabases.splice(0)) database.close();
});

const legacyUpsertSql = `INSERT INTO ad_site_access_record (id, facility_id, record_date, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(facility_id, record_date) DO UPDATE SET
           ad_cost_yen = excluded.ad_cost_yen,
           impression_count = excluded.impression_count,
           click_count = excluded.click_count,
           site_session_count = excluded.site_session_count,
           updated_at = excluded.updated_at`;

const legacySelectSql = "SELECT id, facility_id, record_date, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at FROM ad_site_access_record WHERE facility_id = ? ORDER BY record_date ASC";

type LegacyRecord = {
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

const firstFacility = {
  facilityId: "facility-1",
  recordDate: "2026-12-20",
  adCostYen: 10000,
  impressionCount: 500,
  clickCount: 20,
  siteSessionCount: 120,
  createdAtIso: "2026-12-20T09:00:00.000Z",
  updatedAtIso: "2026-12-20T09:00:00.000Z",
  channel: "google" as const,
};

function openDatabase(): { database: DatabaseSync; repository: D1AdSiteAccessRecordRepository } {
  const { database, d1 } = openMigratedDatabase(["0001_init_auth.sql", "0003_create_facilities.sql", "0005_create_ad_site_access_record.sql", "0013_create_ad_site_access_channel_record.sql"]);
  openDatabases.push(database);
  database.exec("INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-1', 'tenant-umino', 'North Ridge', 'ski_resort', '200000', '2026-12-01T00:00:00.000Z'), ('facility-2', 'tenant-umino', 'South Ridge', 'ski_resort', '200001', '2026-12-01T00:00:00.000Z')");
  return { database, repository: new D1AdSiteAccessRecordRepository(d1 as unknown as D1Database) };
}

function runLegacyUpsert(database: DatabaseSync, values: [string, string, string, number, number, number, number, string, string]): void {
  database.prepare(legacyUpsertSql).run(...values);
}

function readLegacy(database: DatabaseSync, facilityId: string): LegacyRecord[] {
  return database.prepare(legacySelectSql).all(facilityId) as LegacyRecord[];
}

describe("ad site access deploy compatibility", () => {
  it("returns a legacy row as google with a null advance purchase count", async () => {
    const { database, repository } = openDatabase();
    runLegacyUpsert(database, ["legacy-1", "facility-1", "2026-12-20", 10000, 500, 20, 120, "2026-12-20T09:00:00.000Z", "2026-12-20T09:00:00.000Z"]);

    await expect(repository.findByFacilityId("facility-1")).resolves.toEqual([{ ...firstFacility, id: "legacy-1", advancePurchaseCount: null }]);
  });

  it("keeps a new google advance purchase count when the legacy worker updates the figures", async () => {
    const { database, repository } = openDatabase();
    runLegacyUpsert(database, ["legacy-1", "facility-1", "2026-12-20", 10000, 500, 20, 120, "2026-12-20T09:00:00.000Z", "2026-12-20T09:00:00.000Z"]);
    await repository.upsert({ ...firstFacility, id: "channel-1", advancePurchaseCount: 8 });

    runLegacyUpsert(database, ["legacy-2", "facility-1", "2026-12-20", 12000, 650, 31, 140, "2026-12-20T09:00:00.000Z", "2026-12-20T10:00:00.000Z"]);

    await expect(repository.findByFacilityId("facility-1")).resolves.toEqual([{ ...firstFacility, id: "legacy-1", adCostYen: 12000, impressionCount: 650, clickCount: 31, siteSessionCount: 140, advancePurchaseCount: 8, updatedAtIso: "2026-12-20T10:00:00.000Z" }]);
  });

  it("exposes a new google row through the legacy worker read", async () => {
    const { database, repository } = openDatabase();
    await repository.upsert({ ...firstFacility, id: "channel-1", advancePurchaseCount: 8 });

    expect(readLegacy(database, "facility-1")).toEqual([{ id: "channel-1", facility_id: "facility-1", record_date: "2026-12-20", ad_cost_yen: 10000, impression_count: 500, click_count: 20, site_session_count: 120, created_at: "2026-12-20T09:00:00.000Z", updated_at: "2026-12-20T09:00:00.000Z" }]);
  });

  it("does not expose non-google channel writes in the legacy table", async () => {
    const { database, repository } = openDatabase();
    await repository.upsert({ ...firstFacility, id: "channel-1", channel: "line", adCostYen: 7000 });
    await repository.upsert({ ...firstFacility, id: "channel-2", channel: "line", adCostYen: 9000, updatedAtIso: "2026-12-20T10:00:00.000Z" });

    expect(readLegacy(database, "facility-1")).toEqual([]);
  });

  it("isolates facility and date writes without recursion", async () => {
    const { database, repository } = openDatabase();
    const otherDate = { ...firstFacility, id: "channel-2", recordDate: "2026-12-21", adCostYen: 11000 };
    const otherFacility = { ...firstFacility, id: "channel-3", facilityId: "facility-2", adCostYen: 12000 };
    await repository.upsert({ ...firstFacility, id: "channel-1", advancePurchaseCount: 3 });
    await repository.upsert(otherDate);
    await repository.upsert(otherFacility);

    runLegacyUpsert(database, ["legacy-1", "facility-1", "2026-12-20", 13000, 700, 35, 160, "2026-12-20T09:00:00.000Z", "2026-12-20T11:00:00.000Z"]);

    await expect(repository.findByFacilityId("facility-1")).resolves.toEqual([
      { ...firstFacility, id: "channel-1", adCostYen: 13000, impressionCount: 700, clickCount: 35, siteSessionCount: 160, advancePurchaseCount: 3, updatedAtIso: "2026-12-20T11:00:00.000Z" },
      { ...otherDate, advancePurchaseCount: null },
    ]);
    await expect(repository.findByFacilityId("facility-2")).resolves.toEqual([{ ...otherFacility, advancePurchaseCount: null }]);
  });
});
