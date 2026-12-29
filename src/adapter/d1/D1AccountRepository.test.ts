import type { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import type { IssuedAccount } from "../../domain/account/account-issuance";
import { D1AccountRepository } from "./D1AccountRepository";
import { openMigratedDatabase } from "./sqlite-d1-double";

const openDatabases: DatabaseSync[] = [];

afterEach(() => {
  for (const database of openDatabases.splice(0)) database.close();
});

const account: IssuedAccount = {
  tenantId: "tenant-operator",
  id: "user-2",
  loginId: "staff-02",
  displayName: "担当 花子",
  roleId: "role-owner-tenant-operator",
  facilityIds: ["facility-1", "facility-2"],
  createdAtIso: "2026-12-22T00:00:00.000Z",
};

function openWithFacilities() {
  const opened = openMigratedDatabase(["0001_init_auth.sql", "0003_create_facilities.sql", "0006_add_user_role.sql", "0007_create_user_facility_assignments.sql"]);
  openDatabases.push(opened.database);
  opened.database.exec("INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-1', 'tenant-operator', '北の森', 'ski_resort', '200000', '2026-12-01T00:00:00.000Z')");
  opened.database.exec("INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-2', 'tenant-operator', '南の丘', 'golf_course', '150000', '2026-12-01T00:00:00.000Z')");
  return opened;
}

describe("D1AccountRepository", () => {
  it("stores the user with its role, password hash and facility assignments", async () => {
    const { database, d1 } = openWithFacilities();
    const repository = new D1AccountRepository(d1 as unknown as D1Database);

    await repository.insert(account, "hash-value");

    expect(await repository.findByLoginId("staff-02")).toEqual({ id: "user-2" });
    expect(database.prepare("SELECT role_id, password_hash FROM users WHERE id = 'user-2'").get()).toEqual({ role_id: "role-owner-tenant-operator", password_hash: "hash-value" });
    expect(database.prepare("SELECT facility_id FROM user_facility_assignments WHERE user_id = 'user-2' ORDER BY facility_id").all()).toEqual([
      { facility_id: "facility-1" },
      { facility_id: "facility-2" },
    ]);
  });

  it("returns null for an unknown login id", async () => {
    const { d1 } = openWithFacilities();
    expect(await new D1AccountRepository(d1 as unknown as D1Database).findByLoginId("nobody")).toBeNull();
  });

  it("stores no user when an assignment fails, so a half-created account is never left behind", async () => {
    const { database, d1 } = openWithFacilities();
    const repository = new D1AccountRepository(d1 as unknown as D1Database);

    await expect(repository.insert({ ...account, facilityIds: ["facility-1", "missing-facility"] }, "hash-value")).rejects.toThrow();

    expect(database.prepare("SELECT COUNT(*) AS count FROM users WHERE id = 'user-2'").get()).toEqual({ count: 0 });
  });
});
