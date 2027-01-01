import { describe, expect, it, vi } from "vitest";
import { openMigratedDatabase } from "../../adapter/d1/sqlite-d1-double";
import type { Env } from "../index";
import {
  REQUEST_ATTEMPT_LIMIT,
  REQUEST_ATTEMPT_WINDOW_MS,
  checkRequestAttemptLimit,
} from "./limit";

const migrationFileNames = [
  "0001_init_auth.sql",
  "0002_create_sales_record.sql",
  "0003_create_facilities.sql",
  "0004_create_advance_ticket_record.sql",
  "0005_create_ad_site_access_record.sql",
  "0006_add_user_role.sql",
  "0007_create_user_facility_assignments.sql",
  "0008_create_ai_explanation_cache.sql",
  "0009_create_role_area_grants.sql",
  "0010_create_ai_question_usage.sql",
  "0011_create_saas_tables.sql",
];

const nowMs = Date.parse("2026-01-02T03:15:00.000Z");

describe("checkRequestAttemptLimit with a body that is not JSON", () => {
  it("counts the attempt against an empty target and lets the login route answer 400", async () => {
    const { d1 } = createTestDatabase();
    const request = new Request("https://example.test/api/auth/login", { method: "POST", body: "not json" });
    await expect(checkRequestAttemptLimit(request, createEnv(d1 as unknown as D1Database), "/api/auth/login", nowMs)).resolves.toBeNull();
  });
});

function createTestDatabase() {
  return openMigratedDatabase(migrationFileNames);
}

function createEnv(database: D1Database): Env {
  return { DB: database, ASSETS: {} as Fetcher };
}

function createRequest(
  body: Record<string, string | undefined>,
  ipAddress = "192.0.2.10",
): Request {
  return new Request("https://example.test/api/auth/login", {
    method: "POST",
    headers: {
      "CF-Connecting-IP": ipAddress,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

function readAttemptCounts(database: ReturnType<typeof createTestDatabase>["database"]): number[] {
  return (database.prepare("SELECT attempt_count FROM request_attempts ORDER BY attempt_key, window_start").all() as Array<{ attempt_count: number }>).map(
    (row) => row.attempt_count,
  );
}

describe("checkRequestAttemptLimit", () => {
  it("allows the first ten requests", async () => {
    const { database, d1 } = createTestDatabase();
    const env = createEnv(d1 as unknown as D1Database);
    const results = [];

    for (let attempt = 0; attempt < REQUEST_ATTEMPT_LIMIT; attempt += 1) {
      results.push(await checkRequestAttemptLimit(createRequest({ loginId: "login-a" }), env, "/api/auth/login", nowMs));
      expect(readAttemptCounts(database)).toEqual([attempt + 1]);
    }

    expect(results).toEqual(Array.from({ length: REQUEST_ATTEMPT_LIMIT }, () => null));
  });

  it("limits the eleventh with 429 and the too_many_requests body", async () => {
    const { database, d1 } = createTestDatabase();
    const env = createEnv(d1 as unknown as D1Database);
    const request = createRequest({ loginId: "login-a" });

    for (let attempt = 0; attempt < REQUEST_ATTEMPT_LIMIT; attempt += 1) {
      expect(await checkRequestAttemptLimit(request.clone(), env, "/api/auth/login", nowMs)).toBeNull();
    }

    const response = await checkRequestAttemptLimit(request, env, "/api/auth/login", nowMs);

    expect(response?.status).toBe(429);
    const body = (await response?.json()) as { error: string; messages: unknown[] };
    expect(body).toEqual(expect.objectContaining({ error: "too_many_requests" }));
    expect(body.messages.length).toBeGreaterThan(0);
    expect(body.messages.every((message) => typeof message === "string" && /[\u3040-\u30ff\u4e00-\u9fff]/u.test(message))).toBe(true);
    expect(readAttemptCounts(database)).toEqual([REQUEST_ATTEMPT_LIMIT + 1]);
  });

  it.each([
    {
      name: "path",
      basePath: "/api/auth/login",
      variantPath: "/api/auth/password-reset",
      baseBody: { loginId: "login-a" },
      variantBody: { loginId: "login-a" },
      baseIp: "192.0.2.10",
      variantIp: "192.0.2.10",
    },
    {
      name: "IP",
      basePath: "/api/auth/login",
      variantPath: "/api/auth/login",
      baseBody: { loginId: "login-a" },
      variantBody: { loginId: "login-a" },
      baseIp: "192.0.2.10",
      variantIp: "192.0.2.11",
    },
    {
      name: "target",
      basePath: "/api/auth/login",
      variantPath: "/api/auth/login",
      baseBody: { loginId: "login-a" },
      variantBody: { loginId: "login-b" },
      baseIp: "192.0.2.10",
      variantIp: "192.0.2.10",
    },
    {
      name: "e-mail target",
      basePath: "/api/auth/login",
      variantPath: "/api/auth/login",
      baseBody: { loginId: "login-a", email: "a@example.test" },
      variantBody: { loginId: "login-a", email: "b@example.test" },
      baseIp: "192.0.2.10",
      variantIp: "192.0.2.10",
    },
  ])("separates keys by $name", async ({ basePath, variantPath, baseBody, variantBody, baseIp, variantIp }) => {
    const { database, d1 } = createTestDatabase();
    const env = createEnv(d1 as unknown as D1Database);

    for (let attempt = 0; attempt < REQUEST_ATTEMPT_LIMIT; attempt += 1) {
      expect(await checkRequestAttemptLimit(createRequest(baseBody, baseIp), env, basePath, nowMs)).toBeNull();
    }

    expect(await checkRequestAttemptLimit(createRequest(variantBody, variantIp), env, variantPath, nowMs)).toBeNull();
    expect(readAttemptCounts(database).sort((left, right) => left - right)).toEqual([1, REQUEST_ATTEMPT_LIMIT]);
  });

  it("lower-cases the e-mail target", async () => {
    const { database, d1 } = createTestDatabase();
    const env = createEnv(d1 as unknown as D1Database);

    for (let attempt = 0; attempt < REQUEST_ATTEMPT_LIMIT; attempt += 1) {
      expect(await checkRequestAttemptLimit(createRequest({ email: "A@Example.test" }), env, "/api/auth/login", nowMs)).toBeNull();
    }

    const response = await checkRequestAttemptLimit(createRequest({ email: "a@example.test" }), env, "/api/auth/login", nowMs);

    expect(response?.status).toBe(429);
    expect(readAttemptCounts(database)).toEqual([REQUEST_ATTEMPT_LIMIT + 1]);
  });

  it("starts a new count after the window", async () => {
    const { database, d1 } = createTestDatabase();
    const env = createEnv(d1 as unknown as D1Database);
    const request = createRequest({ loginId: "login-a" });
    const windowEndMs = nowMs + REQUEST_ATTEMPT_WINDOW_MS;

    for (let attempt = 0; attempt < REQUEST_ATTEMPT_LIMIT; attempt += 1) {
      expect(await checkRequestAttemptLimit(request.clone(), env, "/api/auth/login", nowMs)).toBeNull();
    }
    expect(await checkRequestAttemptLimit(request.clone(), env, "/api/auth/login", windowEndMs - 1)).toBeTruthy();
    expect(await checkRequestAttemptLimit(request, env, "/api/auth/login", windowEndMs)).toBeNull();
    expect(readAttemptCounts(database).sort((left, right) => left - right)).toEqual([1, REQUEST_ATTEMPT_LIMIT + 1]);
  });

  it("propagates a store failure", async () => {
    const { d1 } = createTestDatabase();
    vi.spyOn(d1, "prepare").mockImplementation(() => {
      throw new Error("store failure");
    });
    const env = createEnv(d1 as unknown as D1Database);

    await expect(
      checkRequestAttemptLimit(createRequest({ loginId: "login-a" }), env, "/api/auth/login", nowMs),
    ).rejects.toThrow("store failure");
  });
});
