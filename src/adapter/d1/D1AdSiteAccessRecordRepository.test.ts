import type { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { D1AdSiteAccessRecordRepository } from "./D1AdSiteAccessRecordRepository";
import { openMigratedDatabase } from "./sqlite-d1-double";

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
  createdAtIso: "2026-12-20T09:00:00.000Z",
  updatedAtIso: "2026-12-20T09:00:00.000Z",
};

describe("D1AdSiteAccessRecordRepository", () => {
  it("replaces the figures for the same facility and date and keeps the original id and creation time", async () => {
    const { database, d1 } = openMigratedDatabase(["0001_init_auth.sql", "0003_create_facilities.sql", "0005_create_ad_site_access_record.sql"]);
    openDatabases.push(database);
    database.exec("INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-1', 'tenant-operator', '北の森', 'ski_resort', '200000', '2026-12-01T00:00:00.000Z')");
    const repository = new D1AdSiteAccessRecordRepository(d1 as unknown as D1Database);

    await repository.upsert({ ...base, id: "ad-1" });
    await repository.upsert({ ...base, id: "ad-2", adCostYen: 12000, clickCount: 25, updatedAtIso: "2026-12-20T10:00:00.000Z" });

    expect(await repository.findByFacilityId("facility-1")).toEqual([{ ...base, id: "ad-1", adCostYen: 12000, clickCount: 25, updatedAtIso: "2026-12-20T10:00:00.000Z" }]);
  });
});
