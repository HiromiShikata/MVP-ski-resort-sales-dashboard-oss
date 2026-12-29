import type { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import type { Facility } from "../../domain/facility/facility";
import { D1FacilityRepository } from "./D1FacilityRepository";
import { openMigratedDatabase } from "./sqlite-d1-double";

const openDatabases: DatabaseSync[] = [];

function openRepository(): D1FacilityRepository {
  const { database, d1 } = openMigratedDatabase(["0001_init_auth.sql", "0003_create_facilities.sql"]);
  openDatabases.push(database);
  return new D1FacilityRepository(d1 as unknown as D1Database);
}

afterEach(() => {
  for (const database of openDatabases.splice(0)) database.close();
});

const north: Facility = { id: "facility-1", tenantId: "tenant-operator", name: "北の森スキー場", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" };
const south: Facility = { id: "facility-2", tenantId: "tenant-operator", name: "南の丘ゴルフ場", facilityType: "golf_course", jmaAreaCode: "150000", createdAtIso: "2026-12-02T00:00:00.000Z" };

describe("D1FacilityRepository", () => {
  it("stores facilities and reads them back with their fields", async () => {
    const repository = openRepository();
    await repository.insert(north);
    await repository.insert(south);

    expect(await repository.findById("facility-1")).toEqual(north);
    expect(await repository.findAll()).toEqual([north, south]);
  });

  it("returns null when the facility is not registered", async () => {
    const repository = openRepository();
    await repository.insert(north);

    expect(await repository.findById("facility-z")).toBeNull();
  });

  it("returns only the requested ids that are registered, and nothing for an empty request", async () => {
    const repository = openRepository();
    await repository.insert(north);

    expect(await repository.findExistingIds(["facility-1", "facility-z"])).toEqual(["facility-1"]);
    expect(await repository.findExistingIds([])).toEqual([]);
  });
});
