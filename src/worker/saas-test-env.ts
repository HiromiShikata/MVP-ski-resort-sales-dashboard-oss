import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { DatabaseSync } from "node:sqlite";
import { type SqliteD1Database } from "../adapter/d1/sqlite-d1-double";
import { createLowIterationPasswordHash } from "../test-support/password-hash-fixture";
import { createSessionToken, hashSessionToken } from "../domain/auth/session-token";
import worker, { type Env } from "./index";

const MIGRATIONS_DIRECTORY = join(dirname(fileURLToPath(import.meta.url)), "../../migrations");
export const SAAS_MIGRATION_FILES = readdirSync(MIGRATIONS_DIRECTORY).filter((name) => name.endsWith(".sql")).sort();
export const TEST_ORIGIN = "https://saas.example.test";
const EXECUTION_CONTEXT = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;

export type CallOptions = { cookie?: string; body?: unknown; ip?: string; headers?: Record<string, string>; rawBody?: string };

export async function callWorker(env: Env, method: string, path: string, options: CallOptions = {}): Promise<Response> {
  const headers: Record<string, string> = { "CF-Connecting-IP": options.ip ?? "203.0.113.10", ...(options.headers ?? {}) };
  if (options.cookie !== undefined) headers.Cookie = `sid=${options.cookie}`;
  let body: string | undefined = options.rawBody;
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }
  return worker.fetch(new Request(`${TEST_ORIGIN}${path}`, { method, headers, body }), env, EXECUTION_CONTEXT);
}

export function databaseOf(env: Env): DatabaseSync {
  return (env.DB as unknown as SqliteD1Database).database;
}

export async function addCustomRoleSession(env: Env, tenantId: string): Promise<string> {
  const database = databaseOf(env);
  const roleId = `role-custom-${tenantId}`;
  const userId = `user-custom-${tenantId}`;
  const passwordHash = await createLowIterationPasswordHash("unused");
  database.prepare("INSERT INTO roles (id, tenant_id, name, kind, facility_scope) VALUES (?1, ?2, 'Staff', 'custom', 'all')").run(roleId, tenantId);
  database.prepare("INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id) VALUES (?1, ?2, 'Staff', ?3, '2030-01-01T00:00:00.000Z', ?4, ?5)").run(userId, `staff-${tenantId}`, passwordHash, tenantId, roleId);
  const token = createSessionToken();
  const hash = await hashSessionToken(token);
  database.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?1, ?2, '2030-01-01T00:00:00.000Z', '2099-01-01T00:00:00.000Z')").run(hash, userId);
  return token;
}

let seededTenantCounter = 0;

export async function seedOwnerTenant(env: Env, password: string, email: string, organizationName: string): Promise<{ cookie: string; userId: string; tenantId: string }> {
  seededTenantCounter += 1;
  const tenantId = `tenant-seeded-${seededTenantCounter}`;
  const roleId = `role-owner-seeded-${seededTenantCounter}`;
  const userId = `user-seeded-${seededTenantCounter}`;
  const timestamp = "2030-01-01T00:00:00.000Z";
  const database = databaseOf(env);
  const passwordHash = await createLowIterationPasswordHash(password);
  database.prepare("INSERT INTO tenants (id, name, created_at) VALUES (?1, ?2, ?3)").run(tenantId, organizationName, timestamp);
  database.prepare("INSERT INTO roles (id, tenant_id, name, kind, facility_scope) VALUES (?1, ?2, 'Owner', 'owner', 'all')").run(roleId, tenantId);
  database.prepare("INSERT INTO users (id, login_id, display_name, password_hash, created_at, email, tenant_id, role_id) VALUES (?1, ?2, 'Owner', ?3, ?4, ?5, ?6, ?7)").run(userId, email, passwordHash, timestamp, email, tenantId, roleId);
  const token = createSessionToken();
  database.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?1, ?2, ?3, '2099-01-01T00:00:00.000Z')").run(await hashSessionToken(token), userId, timestamp);
  return { cookie: token, userId, tenantId };
}
