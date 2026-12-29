import { afterEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { openMigratedDatabase } from "./sqlite-d1-double";

const databases: DatabaseSync[] = [];
afterEach(() => { for (const database of databases.splice(0)) database.close(); });

describe("ticket planning migrations", () => {
  it("stores both new permission areas after migration 0012 while keeping existing grants", () => {
    const opened = openMigratedDatabase(["0001_init_auth.sql", "0002_create_sales_record.sql", "0003_create_facilities.sql", "0004_create_advance_ticket_record.sql", "0005_create_ad_site_access_record.sql", "0006_add_user_role.sql", "0007_create_user_facility_assignments.sql", "0008_create_ai_explanation_cache.sql", "0009_create_role_area_grants.sql", "0010_create_ai_question_usage.sql", "0011_create_ticket_tier_sales_record.sql", "0012_extend_role_area_grants.sql"]);
    databases.push(opened.database);
    opened.database.exec("INSERT INTO tenants (id, name, created_at) VALUES ('tenant-a', 'tenant', '2026-01-01T00:00:00.000Z')");
    opened.database.exec("INSERT INTO roles (id, tenant_id, name, kind, facility_scope) VALUES ('role-a', 'tenant-a', 'role', 'custom', 'assigned')");
    opened.database.exec("INSERT INTO role_permissions (role_id, area, operation) VALUES ('role-a', 'season-pass-sales-plan', 'read'), ('role-a', 'area-visitor-forecast', 'write'), ('role-a', 'sales-registration', 'read')");
    expect(opened.database.prepare("SELECT area, operation FROM role_permissions WHERE role_id = 'role-a' ORDER BY area").all()).toEqual([
      { area: "area-visitor-forecast", operation: "write" },
      { area: "sales-registration", operation: "read" },
      { area: "season-pass-sales-plan", operation: "read" },
    ]);
  });

  it("stores a ticket tier sales record and rejects its duplicate unique key", () => {
    const opened = openMigratedDatabase([
      "0001_init_auth.sql", "0002_create_sales_record.sql", "0003_create_facilities.sql",
      "0004_create_advance_ticket_record.sql", "0005_create_ad_site_access_record.sql", "0006_add_user_role.sql",
      "0007_create_user_facility_assignments.sql", "0008_create_ai_explanation_cache.sql", "0009_create_role_area_grants.sql",
      "0010_create_ai_question_usage.sql", "0011_create_ticket_tier_sales_record.sql", "0012_extend_role_area_grants.sql",
    ]);
    databases.push(opened.database);
    const insert = "INSERT INTO ticket_tier_sales_record (id, facility_id, ticket_type, season, tier_name, sale_date, price_yen, perks, ticket_count, quantity_limit, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
    const values = ["record-1", "facility-a", "season_pass", "2025-26", "早割", "2025-10-01", 10000, "", 2, 10, "2025-10-01T00:00:00.000Z"] as const;
    opened.database.prepare(insert).run(...values);
    expect(() => opened.database.prepare(insert).run("record-2", ...values.slice(1))).toThrow(/UNIQUE constraint failed/);
  });
});
