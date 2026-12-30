import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import { hashPassword } from "../src/domain/auth/password.ts";
import { E2E_DISPLAY_NAME, E2E_LOGIN_ID, E2E_SUPER_ADMIN_DISPLAY_NAME, E2E_SUPER_ADMIN_LOGIN_ID, E2E_UNASSIGNED_LOGIN_IDS } from "./e2e-account.ts";


const wranglerBinary = "node_modules/.bin/wrangler";
const wranglerConfig = process.env.E2E_WRANGLER_CONFIG ?? "";
const migrationsBeforeFacilities = ["0001_init_auth.sql", "0002_create_sales_record.sql"];

function runWranglerSql(stateDirectory: string, sql: string): void {
  execFileSync(wranglerBinary, ["d1", "execute", "DB", "-c", wranglerConfig, "--local", "--persist-to", stateDirectory, "--command", sql], {
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
  });
}

function runWranglerMigrations(stateDirectory: string, subcommand: "apply" | "list"): string {
  return execFileSync(wranglerBinary, ["d1", "migrations", subcommand, "DB", "-c", wranglerConfig, "--local", "--persist-to", stateDirectory], {
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
  });
}

/**
 * Builds the local D1 state the way production reaches it: migrations 0001 and 0002 run first,
 * users that exist before migration 0003 are inserted, and then 0003 to 0010 are applied by the
 * same `migrations apply` command that CI runs against the remote database.
 * The password is generated for each run and is never written to the repository.
 */
export async function seedLocalDatabase(stateDirectory: string, password: string): Promise<void> {
  migrationsBeforeFacilities.forEach((fileName) => {
    runWranglerSql(stateDirectory, readFileSync(`migrations/${fileName}`, "utf8"));
  });
  const recordedMigrations = migrationsBeforeFacilities.map((fileName) => `INSERT INTO d1_migrations (name) VALUES ('${fileName}');`).join("");
  runWranglerSql(
    stateDirectory,
    `CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP));${recordedMigrations}`,
  );
  const passwordHash = await hashPassword(password);
  runWranglerSql(
    stateDirectory,
    `INSERT INTO users (id, login_id, display_name, password_hash, created_at) VALUES ('0b6f3c52-7a0e-4a64-9d4e-6f1f2c3b4a51', '${E2E_LOGIN_ID}', '${E2E_DISPLAY_NAME}', '${passwordHash}', '2026-01-01T00:00:00.000Z');`,
  );
  runWranglerMigrations(stateDirectory, "apply");
  runWranglerSql(
    stateDirectory,
    `UPDATE users SET tenant_id = 'tenant-umino', role_id = 'role-owner-tenant-umino' WHERE login_id = '${E2E_LOGIN_ID}';`,
  );
  runWranglerSql(
    stateDirectory,
    `INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id) VALUES ('3f0c6a1e-5b2d-4c8e-9a7f-2d1b0e4c6a92', '${E2E_SUPER_ADMIN_LOGIN_ID}', '${E2E_SUPER_ADMIN_DISPLAY_NAME}', '${passwordHash}', '2026-01-01T00:00:00.000Z', 'tenant-umino', 'role-super-admin');`,
  );
  runWranglerSql(
    stateDirectory,
    `INSERT INTO users (id, login_id, display_name, password_hash, created_at) VALUES ('5d2e8b71-3c4f-4a9e-8b6d-7e1f0a2c9b13', '${E2E_UNASSIGNED_LOGIN_IDS["flag-on-desktop"]}', 'E2E Unassigned Desktop', '${passwordHash}', '2026-01-03T00:00:00.000Z'), ('9a7c1e42-6b8d-4f3a-a5e2-0c4d9b7f1e68', '${E2E_UNASSIGNED_LOGIN_IDS["flag-on-phone"]}', 'E2E Unassigned Phone', '${passwordHash}', '2026-01-03T00:00:00.000Z'), ('c1d2e3f4-0a1b-4c2d-8e3f-4a5b6c7d8e91', '${E2E_UNASSIGNED_LOGIN_IDS["screens-released-desktop"]}', 'E2E Released Desktop', '${passwordHash}', '2026-01-04T00:00:00.000Z'), ('c1d2e3f4-0a1b-4c2d-8e3f-4a5b6c7d8e92', '${E2E_UNASSIGNED_LOGIN_IDS["screens-released-phone"]}', 'E2E Released Phone', '${passwordHash}', '2026-01-04T00:00:00.000Z');`,
  );
  assert.match(runWranglerMigrations(stateDirectory, "list"), /No migrations to apply/);
}

const stateDirectory = process.env.E2E_STATE_DIR ?? "";
const password = process.env.E2E_PASSWORD ?? "";
assert.notEqual(stateDirectory, "", "E2E_STATE_DIR is required");
assert.notEqual(password, "", "E2E_PASSWORD is required");
assert.notEqual(wranglerConfig, "", "E2E_WRANGLER_CONFIG is required");
await seedLocalDatabase(stateDirectory, password);
