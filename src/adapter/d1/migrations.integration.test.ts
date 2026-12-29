import { readdirSync } from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { D1AuthSessionStore } from "./D1AuthSessionStore";
import { openMigratedDatabase, readMigrationSql } from "./sqlite-d1-double";

const openDatabases: DatabaseSync[] = [];

afterEach(() => {
  for (const database of openDatabases.splice(0)) database.close();
});

const postAuthMigrationNames = () =>
  readdirSync("migrations")
    .filter((name) => /^(000[3-9]|00[1-9]\d)_.*\.sql$/.test(name))
    .sort();

function openAllMigrations(): DatabaseSync {
  const opened = openMigratedDatabase([
    "0001_init_auth.sql",
    "0002_create_sales_record.sql",
  ]);
  openDatabases.push(opened.database);
  for (const migrationName of postAuthMigrationNames())
    opened.database.exec(readMigrationSql(migrationName));
  return opened.database;
}

describe("post-auth migrations", () => {
  it("creates all SaaS tables and the users email column in migration 0011", () => {
    const database = openAllMigrations();
    const tables = database
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all() as { name: string }[];
    expect(tables.map((table) => table.name)).toEqual(
      expect.arrayContaining([
        "sign_up_requests", "tenant_subscriptions", "stripe_events",
        "tenant_document_consents", "password_reset_tokens",
        "user_totp_credentials", "user_recovery_codes", "login_challenges",
        "tenant_oidc_connections", "oidc_login_states", "audit_logs",
        "operator_error_events", "request_attempts", "deleted_tenants",
      ]),
    );
    expect(
      (database.prepare("PRAGMA table_info(users)").all() as { name: string }[]).map(
        (column) => column.name,
      ),
    ).toContain("email");
    expect(() =>
      database.exec(
        "INSERT INTO tenant_subscriptions (tenant_id, plan_code, status, created_at, updated_at) VALUES ('tenant-a', 'standard', 'bogus', '2026-12-28T00:00:00.000Z', '2026-12-28T00:00:00.000Z')",
      ),
    ).toThrow(/CHECK constraint failed/);
  });

  it("does not assign SuperAdmin when the committed migration has no production login input", () => {
    const migration = readMigrationSql("0003_create_facilities.sql");
    expect(migration).toContain("__SUPER_ADMIN_LOGIN_ID__");
    const opened = openMigratedDatabase(["0001_init_auth.sql", "0002_create_sales_record.sql"]);
    openDatabases.push(opened.database);
    opened.database.exec(
      "INSERT INTO users (id, login_id, display_name, password_hash, created_at) VALUES ('user-fictional', 'demo-super-admin', '管理者', 'dummy-hash', '2026-12-01T00:00:00.000Z')",
    );
    opened.database.exec(
      "INSERT INTO users (id, login_id, display_name, password_hash, created_at) VALUES ('user-other', 'other-user', 'その他', 'dummy-hash', '2026-12-01T00:00:00.000Z')",
    );
    for (const migrationName of postAuthMigrationNames()) opened.database.exec(readMigrationSql(migrationName));
    expect(opened.database.prepare("SELECT id, name FROM tenants ORDER BY id").all()).toEqual([
      { id: "tenant-operator", name: "Example Operator" },
    ]);
    expect(opened.database.prepare("SELECT id, tenant_id, name, kind, facility_scope FROM roles ORDER BY id").all()).toEqual([
      { id: "role-owner-tenant-operator", tenant_id: "tenant-operator", name: "Owner", kind: "owner", facility_scope: "all" },
      { id: "role-super-admin", tenant_id: "tenant-operator", name: "SuperAdmin", kind: "super_admin", facility_scope: "all" },
    ]);
    expect(opened.database.prepare("SELECT tenant_id, role_id FROM users WHERE login_id = 'demo-super-admin'").all()).toEqual([
      { tenant_id: null, role_id: null },
    ]);
    expect(opened.database.prepare("SELECT login_id, tenant_id, role_id FROM users WHERE login_id = 'other-user'").all()).toEqual([
      { login_id: "other-user", tenant_id: null, role_id: null },
    ]);
  });

  it("assigns the substituted fictional login the SuperAdmin role the application reads", async () => {
    const migration = readMigrationSql("0003_create_facilities.sql").replaceAll("__SUPER_ADMIN_LOGIN_ID__", "demo-super-admin");
    const opened = openMigratedDatabase(["0001_init_auth.sql", "0002_create_sales_record.sql"]);
    openDatabases.push(opened.database);
    opened.database.exec(
      "INSERT INTO users (id, login_id, display_name, password_hash, created_at) VALUES ('user-fictional', 'demo-super-admin', '管理者', 'dummy-hash', '2026-12-01T00:00:00.000Z')",
    );
    for (const migrationName of postAuthMigrationNames()) opened.database.exec(migrationName === "0003_create_facilities.sql" ? migration : readMigrationSql(migrationName));
    const store = new D1AuthSessionStore(opened.d1 as unknown as D1Database);
    const fictionalAdmin = await store.findUserByLoginId("demo-super-admin");
    expect(fictionalAdmin?.role).toEqual(expect.objectContaining({ kind: "super_admin", facilityScope: "all" }));
  });

  it("stores facility ownership and prevents a facility from belonging to another tenant", () => {
    const database = openAllMigrations();
    expect(database.prepare("PRAGMA table_info(facilities)").all()).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: "tenant_id" })]),
    );
    expect(
      database.prepare("PRAGMA foreign_key_list(facilities)").all(),
    ).toEqual(
      expect.arrayContaining([expect.objectContaining({ table: "tenants" })]),
    );
  });

  it("stores role permissions as read or write operations without fixed role names", () => {
    const database = openAllMigrations();
    const roleColumns = database.prepare("PRAGMA table_info(roles)").all() as {
      name: string;
    }[];
    const permissionColumns = database
      .prepare("PRAGMA table_info(role_permissions)")
      .all() as { name: string }[];

    expect(roleColumns.map((column) => column.name)).toEqual(
      expect.arrayContaining(["tenant_id", "name", "kind", "facility_scope"]),
    );
    expect(permissionColumns.map((column) => column.name)).toEqual(
      expect.arrayContaining(["role_id", "area", "operation"]),
    );
    expect(() =>
      database.exec(
        "INSERT INTO role_permissions (role_id, area, operation) VALUES ('role-owner-tenant-operator', 'sales-registration', 'delete')",
      ),
    ).toThrow(/CHECK constraint failed|FOREIGN KEY constraint failed/);
  });
});
