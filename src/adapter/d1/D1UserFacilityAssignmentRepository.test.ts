import type { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { D1UserFacilityAssignmentRepository } from "./D1UserFacilityAssignmentRepository";
import { openMigratedDatabase } from "./sqlite-d1-double";

const openDatabases: DatabaseSync[] = [];

afterEach(() => {
  for (const database of openDatabases.splice(0)) database.close();
});

describe("D1UserFacilityAssignmentRepository", () => {
  it("returns only the facility ids assigned to the given user, in id order", async () => {
    const { database, d1 } = openMigratedDatabase([
      "0001_init_auth.sql",
      "0003_create_facilities.sql",
      "0006_add_user_role.sql",
      "0007_create_user_facility_assignments.sql",
    ]);
    openDatabases.push(database);
    database.exec(
      "INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id) VALUES ('user-1', 'staff-1', '担当者', 'hash', '2026-12-01T00:00:00.000Z', 'tenant-operator', 'role-owner-tenant-operator')",
    );
    database.exec(
      "INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id) VALUES ('user-2', 'staff-2', '担当者', 'hash', '2026-12-01T00:00:00.000Z', 'tenant-operator', 'role-owner-tenant-operator')",
    );
    database.exec(
      "INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-1', 'tenant-operator', '北の森', 'ski_resort', '200000', '2026-12-01T00:00:00.000Z')",
    );
    database.exec(
      "INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-2', 'tenant-operator', '南の丘', 'golf_course', '150000', '2026-12-01T00:00:00.000Z')",
    );
    database.exec(
      "INSERT INTO user_facility_assignments (user_id, facility_id) VALUES ('user-1', 'facility-2')",
    );
    database.exec(
      "INSERT INTO user_facility_assignments (user_id, facility_id) VALUES ('user-1', 'facility-1')",
    );
    database.exec(
      "INSERT INTO user_facility_assignments (user_id, facility_id) VALUES ('user-2', 'facility-1')",
    );
    const repository = new D1UserFacilityAssignmentRepository(
      d1 as unknown as D1Database,
    );

    expect(await repository.findAssignedFacilityIds("user-1")).toEqual([
      "facility-1",
      "facility-2",
    ]);
    expect(await repository.findAssignedFacilityIds("user-3")).toEqual([]);
  });
});
