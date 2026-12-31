import type { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { D1AdSiteAccessRecordRepository } from "./D1AdSiteAccessRecordRepository";
import { openMigratedDatabase, readMigrationSql } from "./sqlite-d1-double";

const openDatabases: DatabaseSync[] = [];

afterEach(() => {
  for (const database of openDatabases.splice(0)) database.close();
});

const base = {
  facilityId: "facility-1",
  recordDate: "2026-12-20",
  adCostYen: 10000,
  impressionCount: 500,
  clickCount: 20,
  siteSessionCount: 120,
  advancePurchaseCount: null,
  createdAtIso: "2026-12-20T09:00:00.000Z",
  updatedAtIso: "2026-12-20T09:00:00.000Z",
  channel: "google" as const,
};

describe("D1AdSiteAccessRecordRepository", () => {
  it("stores the advance purchase count per channel and keeps an unregistered count as null", async () => {
    const { database, d1 } = openMigratedDatabase(["0001_init_auth.sql", "0003_create_facilities.sql", "0005_create_ad_site_access_record.sql", "0013_create_ad_site_access_channel_record.sql"]);
    openDatabases.push(database);
    database.exec("INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-1', 'tenant-umino', '北の森', 'ski_resort', '200000', '2026-12-01T00:00:00.000Z')");
    const repository = new D1AdSiteAccessRecordRepository(d1 as unknown as D1Database);

    await repository.upsert({ ...base, id: "ad-1", advancePurchaseCount: 3 });
    await repository.upsert({ ...base, id: "ad-2", channel: "line", advancePurchaseCount: null });

    const stored = await repository.findByFacilityId("facility-1");
    expect(stored).toHaveLength(2);
    expect(stored).toEqual(expect.arrayContaining([
      expect.objectContaining({ channel: "google", advancePurchaseCount: 3 }),
      expect.objectContaining({ channel: "line", advancePurchaseCount: null }),
    ]));
  });

  it("replaces the figures for the same facility and date and keeps the original id and creation time", async () => {
    const { database, d1 } = openMigratedDatabase(["0001_init_auth.sql", "0003_create_facilities.sql", "0005_create_ad_site_access_record.sql", "0013_create_ad_site_access_channel_record.sql"]);
    openDatabases.push(database);
    database.exec("INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-1', 'tenant-umino', '北の森', 'ski_resort', '200000', '2026-12-01T00:00:00.000Z')");
    const repository = new D1AdSiteAccessRecordRepository(d1 as unknown as D1Database);

    await repository.upsert({ ...base, id: "ad-1" });
    await repository.upsert({ ...base, id: "ad-2", adCostYen: 12000, clickCount: 25, updatedAtIso: "2026-12-20T10:00:00.000Z" });

    expect(await repository.findByFacilityId("facility-1")).toEqual([{ ...base, id: "ad-1", adCostYen: 12000, clickCount: 25, updatedAtIso: "2026-12-20T10:00:00.000Z" }]);
  });

  it("stores one record per facility, date, and channel in the channel table", async () => {
    const { database, d1 } = openMigratedDatabase(["0001_init_auth.sql", "0003_create_facilities.sql"]);
    openDatabases.push(database);
    database.exec("INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-1', 'tenant-umino', '北の森', 'ski_resort', '200000', '2026-12-01T00:00:00.000Z')");
    database.exec(`CREATE TABLE ad_site_access_channel_record (
      id TEXT PRIMARY KEY,
      facility_id TEXT NOT NULL REFERENCES facilities(id),
      record_date TEXT NOT NULL,
      channel TEXT NOT NULL CHECK (channel IN ('google','yahoo','meta','line','flyer','organic')),
      ad_cost_yen INTEGER,
      impression_count INTEGER,
      click_count INTEGER,
      site_session_count INTEGER NOT NULL,
      advance_purchase_count INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (facility_id, record_date, channel)
    )`);
    const repository = new D1AdSiteAccessRecordRepository(d1 as unknown as D1Database);
    const google = { ...base, channel: "google" as const, id: "ad-google" };
    const line = { ...base, channel: "line" as const, id: "ad-line", adCostYen: 20000 };

    await repository.upsert(google);
    await repository.upsert(line);

    expect(await repository.findByFacilityId("facility-1")).toEqual(expect.arrayContaining([google, line]));
    expect((await repository.findByFacilityId("facility-1"))).toHaveLength(2);
  });

  it("copies legacy rows into the google channel when the channel migration is applied", async () => {
    const { database, d1 } = openMigratedDatabase(["0001_init_auth.sql", "0003_create_facilities.sql", "0005_create_ad_site_access_record.sql"]);
    openDatabases.push(database);
    database.exec("INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-1', 'tenant-umino', '北の森', 'ski_resort', '200000', '2026-12-01T00:00:00.000Z')");
    database.exec("INSERT INTO ad_site_access_record (id, facility_id, record_date, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at) VALUES ('legacy-1', 'facility-1', '2026-12-20', 10000, 500, 20, 120, '2026-12-20T09:00:00.000Z', '2026-12-20T09:00:00.000Z')");
    database.exec(readMigrationSql("0013_create_ad_site_access_channel_record.sql"));

    const repository = new D1AdSiteAccessRecordRepository(d1 as unknown as D1Database);

    expect(await repository.findByFacilityId("facility-1")).toEqual([{ ...base, id: "legacy-1" }]);
  });
});
