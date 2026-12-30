import type { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { TENANT_LIST_SQL } from "../../worker/api";
import { openMigratedDatabase } from "./sqlite-d1-double";

const openDatabases: DatabaseSync[] = [];

afterEach(() => {
  for (const database of openDatabases.splice(0)) database.close();
});

// The tenants table and the operator seed exactly as applied by a database created before the SaaS change.
const LEGACY_TENANT_SEED_SQL = `
CREATE TABLE tenants (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL);
INSERT INTO tenants (id, name, created_at) VALUES ('tenant-umino', '海野制作株式会社', CURRENT_TIMESTAMP);
`;

function tenantIdsInListOrder(database: DatabaseSync): string[] {
  return (database.prepare(TENANT_LIST_SQL).all() as { id: string }[]).map((row) => row.id);
}

describe("tenant list order with the SaaS flag unset", () => {
  it("keeps the operator tenant first on a database created before this change", () => {
    const opened = openMigratedDatabase(["0001_init_auth.sql", "0002_create_sales_record.sql"]);
    openDatabases.push(opened.database);
    opened.database.exec(LEGACY_TENANT_SEED_SQL);
    // A tenant with the same created_at as the seed sorts by id, so the operator must be placed first explicitly.
    opened.database.exec(
      "INSERT INTO tenants (id, name, created_at) SELECT 'tenant-0001', 'Second tenant', created_at FROM tenants WHERE id = 'tenant-umino'",
    );

    expect(tenantIdsInListOrder(opened.database)).toEqual(["tenant-umino", "tenant-0001"]);
  });

  it("keeps the seeded operator tenant first on a new database", () => {
    const opened = openMigratedDatabase([
      "0001_init_auth.sql",
      "0002_create_sales_record.sql",
      "0003_create_facilities.sql",
    ]);
    openDatabases.push(opened.database);
    const seededIds = (opened.database.prepare("SELECT id FROM tenants").all() as { id: string }[]).map(
      (row) => row.id,
    );
    expect(seededIds).toHaveLength(1);
    opened.database.exec(
      `INSERT INTO tenants (id, name, created_at) SELECT 'tenant-0001', 'Second tenant', created_at FROM tenants WHERE id = '${seededIds[0]}'`,
    );

    expect(tenantIdsInListOrder(opened.database)[0]).toBe(seededIds[0]);
  });
});
