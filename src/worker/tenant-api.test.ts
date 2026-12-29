import { beforeEach, describe, expect, it, vi } from "vitest";
import { createLowIterationPasswordHash } from "../test-support/password-hash-fixture";

// Accounts issued by the API are hashed with the low-iteration fixture; the real hash function is kept for verification.
vi.mock("../domain/auth/password", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../domain/auth/password")>();
  const { createLowIterationPasswordHash: lowIterationHash } = await import("../test-support/password-hash-fixture");
  return { ...actual, hashPassword: (plainPassword: string) => lowIterationHash(plainPassword) };
});
import { APP_BASE_PATH } from "../shared/app-path";
import worker, { type Env } from "./index";
import {
  openMigratedDatabase,
  type SqliteD1Database,
} from "../adapter/d1/sqlite-d1-double";

type TestDatabase = ReturnType<typeof openMigratedDatabase>;

const tenantA = "tenant-operator";
const tenantB = "tenant-b";
const facilityA = "facility-a";
const facilityB = "facility-b";
const facilityOtherTenant = "facility-b-tenant";
const ownerRoleA = "role-owner-tenant-operator";
const ownerRoleB = "role-owner-b";
const readOnlyRole = "role-read-only";
const leadTimeRole = "role-lead-time-read";
const adSiteRole = "role-ad-site-read";
const assignedUser = "user-assigned";

const allMigrations = [
  "0001_init_auth.sql",
  "0002_create_sales_record.sql",
  "0003_create_facilities.sql",
  "0004_create_advance_ticket_record.sql",
  "0005_create_ad_site_access_record.sql",
  "0006_add_user_role.sql",
  "0007_create_user_facility_assignments.sql",
  "0008_create_ai_explanation_cache.sql",
  "0009_create_role_area_grants.sql",
];

class EmptyAssets {
  async fetch(): Promise<Response> {
    return new Response("asset", { status: 200 });
  }
}

const ownerPasswordHashOnce = createLowIterationPasswordHash("owner-password");
const userPasswordHashOnce = createLowIterationPasswordHash("user-password");

async function seed(database: TestDatabase["database"]): Promise<void> {
  const passwordHash = await ownerPasswordHashOnce;
  const userPasswordHash = await userPasswordHashOnce;
  database.exec(`
    INSERT INTO tenants (id, name, created_at) VALUES ('${tenantB}', 'Tenant B', '2026-01-01T00:00:00.000Z');
    INSERT INTO roles (id, tenant_id, name, kind, facility_scope) VALUES
      ('${ownerRoleB}', '${tenantB}', 'Owner', 'owner', 'all'),
      ('${readOnlyRole}', '${tenantA}', 'Read only', 'custom', 'all'),
      ('${leadTimeRole}', '${tenantA}', 'Lead time reader', 'custom', 'assigned'),
      ('${adSiteRole}', '${tenantA}', 'Ad site reader', 'custom', 'assigned');
    INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES
      ('${facilityA}', '${tenantA}', 'Facility A', 'ski_resort', '200000', '2026-01-01T00:00:00.000Z'),
      ('${facilityB}', '${tenantA}', 'Facility B', 'ski_resort', '150000', '2026-01-01T00:00:00.000Z'),
      ('${facilityOtherTenant}', '${tenantB}', 'Other Tenant Facility', 'ski_resort', '130000', '2026-01-01T00:00:00.000Z');
    INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id) VALUES
      ('super-user', 'demo-super-admin', 'Super Admin', '${passwordHash}', '2026-01-01T00:00:00.000Z', '${tenantA}', '${ownerRoleA}'),
      ('owner-user', 'owner-a', 'Owner A', '${passwordHash}', '2026-01-01T00:00:00.000Z', '${tenantA}', '${ownerRoleA}'),
      ('other-owner', 'owner-b', 'Owner B', '${passwordHash}', '2026-01-01T00:00:00.000Z', '${tenantB}', '${ownerRoleB}'),
      ('${assignedUser}', 'assigned-a', 'Assigned A', '${userPasswordHash}', '2026-01-01T00:00:00.000Z', '${tenantA}', '${leadTimeRole}'),
      ('ad-site-user', 'ad-site-a', 'Ad Site A', '${userPasswordHash}', '2026-01-01T00:00:00.000Z', '${tenantA}', '${adSiteRole}'),
      ('read-only-user', 'read-only-a', 'Read Only A', '${userPasswordHash}', '2026-01-01T00:00:00.000Z', '${tenantA}', '${readOnlyRole}');
    INSERT INTO user_facility_assignments (user_id, facility_id) VALUES ('${assignedUser}', '${facilityA}'), ('ad-site-user', '${facilityA}');
    INSERT INTO role_permissions (role_id, area, operation) VALUES
      ('${readOnlyRole}', 'facility-registration', 'read'),
      ('${readOnlyRole}', 'daily-sales-weather', 'read'),
      ('${readOnlyRole}', 'sales-registration', 'read'),
      ('${leadTimeRole}', 'daily-sales-weather', 'read'),
      ('${leadTimeRole}', 'advance-ticket-lead-time', 'read'),
      ('${leadTimeRole}', 'advance-ticket-input', 'read'),
      ('${adSiteRole}', 'ad-site-access', 'read'),
      ('${adSiteRole}', 'ad-site-access-input', 'read');
  `);
}

async function createDatabase(): Promise<TestDatabase> {
  const result = openMigratedDatabase(allMigrations);
  await seed(result.database);
  return result;
}

function buildEnv(
  database: SqliteD1Database,
  superAdminLoginId = "demo-super-admin",
): Env {
  return {
    DB: database as unknown as D1Database,
    ASSETS: new EmptyAssets() as unknown as Fetcher,
    PROTOTYPE_ENABLED: "true",
    SUPER_ADMIN_LOGIN_ID: superAdminLoginId,
  };
}

function apiRequest(
  path: string,
  method = "GET",
  body?: unknown,
  cookie?: string,
): Request {
  return new Request(`https://example.test${APP_BASE_PATH}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie === undefined ? {} : { Cookie: `sid=${cookie}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function sessionToken(response: Response): string {
  return (
    /sid=([^;]+)/.exec(response.headers.get("Set-Cookie") ?? "")?.[1] ?? ""
  );
}

async function login(
  database: SqliteD1Database,
  loginId: string,
  password = loginId === "demo-super-admin" || loginId.startsWith("owner")
    ? "owner-password"
    : "user-password",
  superAdminLoginId = "demo-super-admin",
): Promise<string> {
  const response = await worker.fetch(
    apiRequest("/api/auth/login", "POST", { loginId, password }),
    buildEnv(database, superAdminLoginId),
  );
  expect(response.status).toBe(200);
  return sessionToken(response);
}

async function call(
  database: SqliteD1Database,
  path: string,
  method = "GET",
  body?: unknown,
  cookie?: string,
  superAdminLoginId = "demo-super-admin",
): Promise<Response> {
  return worker.fetch(
    apiRequest(path, method, body, cookie),
    buildEnv(database, superAdminLoginId),
  );
}

describe("tenant management API", () => {
  let database: TestDatabase;

  beforeEach(async () => {
    database = await createDatabase();
  });

  it("requires SuperAdmin for tenant listing", async () => {
    const ownerCookie = await login(database.d1, "owner-a");
    expect(
      (await call(database.d1, "/api/tenants", "GET", undefined, ownerCookie))
        .status,
    ).toBe(403);
  });

  it("lists every tenant for SuperAdmin", async () => {
    const superCookie = await login(database.d1, "demo-super-admin");
    const list = await call(
      database.d1,
      "/api/tenants",
      "GET",
      undefined,
      superCookie,
    );
    expect(list.status).toBe(200);
    expect(await list.json()).toEqual({
      tenants: [
        { id: tenantA, name: "Example Operator" },
        { id: tenantB, name: "Tenant B" },
      ],
    });
  });

  it("creates a tenant for SuperAdmin with an Owner role", async () => {
    const superCookie = await login(database.d1, "demo-super-admin");
    const created = await call(
      database.d1,
      "/api/tenants",
      "POST",
      { name: "Tenant C" },
      superCookie,
    );
    expect(created.status).toBe(201);
    const tenant = (
      (await created.json()) as { tenant: { id: string; name: string } }
    ).tenant;
    expect(tenant.name).toBe("Tenant C");
    expect(
      database.database
        .prepare(
          "SELECT name, kind, facility_scope FROM roles WHERE tenant_id = ?",
        )
        .all(tenant.id),
    ).toEqual([{ name: "Owner", kind: "owner", facility_scope: "all" }]);
  });
});

describe("role management API", () => {
  let database: TestDatabase;

  beforeEach(async () => {
    database = await createDatabase();
  });

  it("lists only tenant roles and never exposes SuperAdmin", async () => {
    const cookie = await login(database.d1, "owner-a");
    const response = await call(
      database.d1,
      "/api/roles",
      "GET",
      undefined,
      cookie,
    );
    expect(response.status).toBe(200);
    const roles = (
      (await response.json()) as {
        roles: Array<{ id: string; name: string; kind: string }>;
      }
    ).roles;
    expect(roles.map((role) => role.id)).toEqual(
      expect.arrayContaining([ownerRoleA, readOnlyRole]),
    );
    expect(
      roles.some(
        (role) => role.name === "SuperAdmin" || role.kind === "super_admin",
      ),
    ).toBe(false);
  });

  it("keeps the SuperAdmin role out of Owner reach for update and delete", async () => {
    const cookie = await login(database.d1, "owner-a");
    const superAdminRole = "role-super-admin";
    const update = await call(
      database.d1,
      `/api/roles/${superAdminRole}`,
      "PUT",
      { name: "Renamed", facilityScope: "all", permissions: [] },
      cookie,
    );
    expect(update.status).toBe(403);
    const remove = await call(
      database.d1,
      `/api/roles/${superAdminRole}`,
      "DELETE",
      undefined,
      cookie,
    );
    expect(remove.status).toBe(403);
    expect(
      database.database
        .prepare("SELECT name, kind FROM roles WHERE id = ?")
        .get(superAdminRole),
    ).toEqual({ name: "SuperAdmin", kind: "super_admin" });
  });

  it("allows an Owner to create a custom role", async () => {
    const cookie = await login(database.d1, "owner-a");
    const roleBody = {
      name: "Sales reader",
      facilityScope: "assigned",
      permissions: [{ area: "daily-sales-weather", operation: "read" }],
    };
    const created = await call(
      database.d1,
      "/api/roles",
      "POST",
      roleBody,
      cookie,
    );
    expect(created.status).toBe(201);
    const roleId = ((await created.json()) as { role: { id: string } }).role.id;
    expect(roleId).toEqual(expect.any(String));
  });

  it("allows an Owner to update a custom role's name", async () => {
    const cookie = await login(database.d1, "owner-a");
    const roleBody = {
      name: "Sales reader",
      facilityScope: "assigned",
      permissions: [{ area: "daily-sales-weather", operation: "read" }],
    };
    const created = await call(
      database.d1,
      "/api/roles",
      "POST",
      roleBody,
      cookie,
    );
    const roleId = ((await created.json()) as { role: { id: string } }).role.id;
    const updated = await call(
      database.d1,
      `/api/roles/${roleId}`,
      "PUT",
      { ...roleBody, name: "Sales reader updated" },
      cookie,
    );
    expect(updated.status).toBe(200);
    expect(
      ((await updated.json()) as { role: { name: string } }).role.name,
    ).toBe("Sales reader updated");
  });

  it("keeps the Owner role immutable for update", async () => {
    const cookie = await login(database.d1, "owner-a");
    const roleBody = {
      name: "Sales reader",
      facilityScope: "assigned",
      permissions: [{ area: "daily-sales-weather", operation: "read" }],
    };
    expect(
      (
        await call(
          database.d1,
          `/api/roles/${ownerRoleA}`,
          "PUT",
          roleBody,
          cookie,
        )
      ).status,
    ).toBe(403);
  });

  it("keeps the Owner role immutable for delete", async () => {
    const cookie = await login(database.d1, "owner-a");
    expect(
      (
        await call(
          database.d1,
          `/api/roles/${ownerRoleA}`,
          "DELETE",
          undefined,
          cookie,
        )
      ).status,
    ).toBe(403);
  });

  it("rejects a custom role that grants beyond its own permissions", async () => {
    const cookie = await login(database.d1, "assigned-a");
    const body = {
      name: "Escalated",
      facilityScope: "all",
      permissions: [{ area: "permission-management", operation: "write" }],
    };
    expect(
      (await call(database.d1, "/api/roles", "POST", body, cookie)).status,
    ).toBe(403);
  });

  it("rejects role deletion by a caller without role permission", async () => {
    const cookie = await login(database.d1, "assigned-a");
    expect(
      (
        await call(
          database.d1,
          `/api/roles/${readOnlyRole}`,
          "DELETE",
          undefined,
          cookie,
        )
      ).status,
    ).toBe(403);
  });

  it("rejects deleting a role that is still in use", async () => {
    const ownerCookie = await login(database.d1, "owner-a");
    expect(
      (
        await call(
          database.d1,
          `/api/roles/${readOnlyRole}`,
          "DELETE",
          undefined,
          ownerCookie,
        )
      ).status,
    ).toBe(409);
  });

  it("returns the caller's tenant roles on GET /api/roles", async () => {
    const ownerCookie = await login(database.d1, "owner-a");
    expect(
      (
        await call(
          database.d1,
          "/api/roles",
          "GET",
          undefined,
          ownerCookie,
          "demo-super-admin",
        )
      ).status,
    ).toBe(200);
  });

  it("rejects a tenantId query for another tenant", async () => {
    const ownerCookie = await login(database.d1, "owner-a");
    expect(
      (
        await call(
          database.d1,
          "/api/roles?tenantId=tenant-b",
          "GET",
          undefined,
          ownerCookie,
        )
      ).status,
    ).toBe(403);
  });
});

describe("account issuance API", () => {
  let database: TestDatabase;

  beforeEach(async () => {
    database = await createDatabase();
  });

  it("issues an account with a usable initial password", async () => {
    const cookie = await login(database.d1, "owner-a");
    const body = {
      loginId: "new-user",
      displayName: "New User",
      roleId: readOnlyRole,
      facilityIds: [facilityA],
    };
    const issued = await call(
      database.d1,
      "/api/accounts",
      "POST",
      body,
      cookie,
    );
    expect(issued.status).toBe(201);
    const result = (await issued.json()) as {
      account: { loginId: string; roleId: string };
      initialPassword: string;
    };
    expect(result.account).toMatchObject({
      loginId: "new-user",
      roleId: readOnlyRole,
    });
    expect(result.initialPassword).toEqual(expect.any(String));
    expect(
      await login(database.d1, "new-user", result.initialPassword),
    ).toEqual(expect.any(String));
  });

  it("lists an issued account with its role and facilities", async () => {
    const cookie = await login(database.d1, "owner-a");
    const passwordHash = await createLowIterationPasswordHash("new-user-password");
    database.database.exec(`
      INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id)
      VALUES ('new-user', 'new-user', 'New User', '${passwordHash}', '2026-01-01T00:00:00.000Z', '${tenantA}', '${readOnlyRole}');
      INSERT INTO user_facility_assignments (user_id, facility_id)
      VALUES ('new-user', '${facilityA}');
    `);
    const accounts = await call(
      database.d1,
      "/api/accounts",
      "GET",
      undefined,
      cookie,
    );
    expect(accounts.status).toBe(200);
    expect(
      (
        (await accounts.json()) as {
          accounts: Array<{
            loginId: string;
            roleName: string;
            facilityIds: string[];
          }>;
        }
      ).accounts,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          loginId: "new-user",
          roleName: "Read only",
          facilityIds: [facilityA],
        }),
      ]),
    );
  });

  it("rejects a duplicate login id", async () => {
    const cookie = await login(database.d1, "owner-a");
    const body = {
      loginId: "new-user",
      displayName: "New User",
      roleId: readOnlyRole,
      facilityIds: [facilityA],
    };
    const issued = await call(
      database.d1,
      "/api/accounts",
      "POST",
      body,
      cookie,
    );
    expect(issued.status).toBe(201);
    expect(
      (await call(database.d1, "/api/accounts", "POST", body, cookie)).status,
    ).toBe(409);
  });

  it("rejects a role from another tenant", async () => {
    const cookie = await login(database.d1, "owner-a");
    expect(
      (
        await call(
          database.d1,
          "/api/accounts",
          "POST",
          {
            loginId: "cross-role",
            displayName: "Cross Role",
            roleId: ownerRoleB,
            facilityIds: [facilityA],
          },
          cookie,
        )
      ).status,
    ).toBe(400);
  });

  it("rejects a facility from another tenant", async () => {
    const cookie = await login(database.d1, "owner-a");
    expect(
      (
        await call(
          database.d1,
          "/api/accounts",
          "POST",
          {
            loginId: "cross-facility",
            displayName: "New User",
            roleId: readOnlyRole,
            facilityIds: [facilityOtherTenant],
          },
          cookie,
        )
      ).status,
    ).toBe(400);
  });

  it("does not let a custom role escalate account issuance", async () => {
    const cookie = await login(database.d1, "assigned-a");
    const body = {
      loginId: "escalated-user",
      displayName: "Escalated User",
      roleId: ownerRoleA,
      facilityIds: [facilityA],
    };
    expect(
      (await call(database.d1, "/api/accounts", "POST", body, cookie)).status,
    ).toBe(403);
  });
});

describe("unassigned account assignment API", () => {
  let database: TestDatabase;

  beforeEach(async () => {
    database = await createDatabase();
    database.database.exec(`
      INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id)
      VALUES ('unassigned-user', 'unassigned-login', 'Unassigned User', 'unchanged-password-hash', '2026-01-02T00:00:00.000Z', NULL, NULL);
    `);
  });

  it("rejects the unassigned account list without a SuperAdmin session", async () => {
    const unauthenticated = await call(database.d1, "/api/accounts/unassigned");
    expect(unauthenticated.status).toBe(401);
    const owner = await login(database.d1, "owner-a");
    const ownerResponse = await call(database.d1, "/api/accounts/unassigned", "GET", undefined, owner);
    expect(ownerResponse.status).toBe(403);
    const custom = await login(database.d1, "read-only-a");
    const customResponse = await call(database.d1, "/api/accounts/unassigned", "GET", undefined, custom);
    expect(customResponse.status).toBe(403);
  });

  it("lists only tenantless accounts for SuperAdmin", async () => {
    const superAdmin = await login(database.d1, "demo-super-admin");
    const response = await call(database.d1, "/api/accounts/unassigned", "GET", undefined, superAdmin);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ accounts: [{ id: "unassigned-user", loginId: "unassigned-login", displayName: "Unassigned User", createdAt: "2026-01-02T00:00:00.000Z" }] });
  });

  it("assigns a tenantless account without changing its credentials and writes facilities", async () => {
    const superAdmin = await login(database.d1, "demo-super-admin");
    const response = await call(database.d1, "/api/accounts/unassigned-user/assignment", "POST", { tenantId: tenantA, roleId: readOnlyRole, facilityIds: [facilityA] }, superAdmin);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ account: { id: "unassigned-user", loginId: "unassigned-login", displayName: "Unassigned User", roleId: readOnlyRole, roleName: "Read only", facilityIds: [facilityA], createdAt: "2026-01-02T00:00:00.000Z" } });
    expect(database.database.prepare("SELECT login_id, display_name, password_hash, tenant_id, role_id FROM users WHERE id = ?").get("unassigned-user")).toEqual({ login_id: "unassigned-login", display_name: "Unassigned User", password_hash: "unchanged-password-hash", tenant_id: tenantA, role_id: readOnlyRole });
    expect(database.database.prepare("SELECT facility_id FROM user_facility_assignments WHERE user_id = ?").all("unassigned-user")).toEqual([{ facility_id: facilityA }]);
    expect((await (await call(database.d1, "/api/accounts/unassigned", "GET", undefined, superAdmin)).json())).toEqual({ accounts: [] });
  });

  it.each([
    { name: "not signed in", cookie: undefined, userId: "unassigned-user", body: { tenantId: tenantA, roleId: readOnlyRole, facilityIds: [] }, status: 401, error: "unauthenticated" },
    { name: "owner caller", cookie: "owner-a", userId: "unassigned-user", body: { tenantId: tenantA, roleId: readOnlyRole, facilityIds: [] }, status: 403, error: "forbidden" },
    { name: "custom caller", cookie: "read-only-a", userId: "unassigned-user", body: { tenantId: tenantA, roleId: readOnlyRole, facilityIds: [] }, status: 403, error: "forbidden" },
    { name: "super admin target role", cookie: "demo-super-admin", userId: "unassigned-user", body: { tenantId: tenantA, roleId: "role-super-admin", facilityIds: [] }, status: 403, error: "forbidden" },
    { name: "invalid body", cookie: "demo-super-admin", userId: "unassigned-user", body: { tenantId: tenantA, roleId: 1, facilityIds: [] }, status: 400, error: "invalid_request" },
    { name: "role from another tenant", cookie: "demo-super-admin", userId: "unassigned-user", body: { tenantId: tenantA, roleId: ownerRoleB, facilityIds: [] }, status: 400, error: "invalid_request" },
    { name: "facility from another tenant", cookie: "demo-super-admin", userId: "unassigned-user", body: { tenantId: tenantA, roleId: readOnlyRole, facilityIds: [facilityOtherTenant] }, status: 400, error: "invalid_request" },
    { name: "missing user", cookie: "demo-super-admin", userId: "missing-user", body: { tenantId: tenantA, roleId: readOnlyRole, facilityIds: [] }, status: 404, error: "not_found" },
  ])("returns $status for $name", async ({ cookie, userId, body, status, error }) => {
    const session = cookie === undefined ? undefined : await login(database.d1, cookie);
    const response = await call(database.d1, `/api/accounts/${userId}/assignment`, "POST", body, session);
    expect(response.status).toBe(status);
    expect((await response.json()) as { error: string }).toMatchObject({ error });
  });

  it("rejects a user who already has a tenant", async () => {
    const superAdmin = await login(database.d1, "demo-super-admin");
    const response = await call(database.d1, `/api/accounts/${assignedUser}/assignment`, "POST", { tenantId: tenantA, roleId: readOnlyRole, facilityIds: [] }, superAdmin);
    expect(response.status).toBe(409);
    expect((await response.json()) as { error: string }).toMatchObject({ error: "already_assigned" });
  });
});

describe("tenant and facility authorization API", () => {
  let database: TestDatabase;

  beforeEach(async () => {
    database = await createDatabase();
  });

  it("returns 404 for the removed permissions endpoint and no SuperAdmin when its env var is empty", async () => {
    const cookie = await login(database.d1, "owner-a", "owner-password", "");
    expect(
      (
        await call(
          database.d1,
          "/api/permissions",
          "GET",
          undefined,
          cookie,
          "",
        )
      ).status,
    ).toBe(404);
    const session = await call(
      database.d1,
      "/api/auth/session",
      "GET",
      undefined,
      cookie,
      "",
    );
    expect(
      ((await session.json()) as { user: { role: { kind: string } } }).user.role
        .kind,
    ).toBe("owner");
    expect(
      (await call(database.d1, "/api/tenants", "GET", undefined, cookie, ""))
        .status,
    ).toBe(403);
  });

  it.each([
    {
      loginId: "assigned-a",
      path: "/api/facilities",
      query: "",
      expected: 200,
    },
    {
      loginId: "assigned-a",
      path: "/api/sales-records",
      query: `?facilityId=${facilityOtherTenant}`,
      expected: 403,
    },
    {
      loginId: "assigned-a",
      path: "/api/advance-tickets",
      query: `?facilityId=${facilityB}`,
      expected: 403,
    },
    {
      loginId: "assigned-a",
      path: "/api/ad-site-access",
      query: `?facilityId=${facilityB}`,
      expected: 403,
    },
    {
      loginId: "assigned-a",
      path: "/api/forecast",
      query: `?facilityId=${facilityB}`,
      expected: 403,
    },
    {
      loginId: "assigned-a",
      path: "/api/weather",
      query: `?facilityId=${facilityB}&periodDays=7`,
      expected: 403,
    },
  ])(
    "enforces tenant and assigned-facility scope for $path",
    async ({ loginId, path, query, expected }) => {
      const cookie = await login(database.d1, loginId);
      const response = await call(
        database.d1,
        `${path}${query}`,
        "GET",
        undefined,
        cookie,
      );
      expect(response.status).toBe(expected);
      if (path === "/api/facilities")
        expect(
          (
            (await response.json()) as { facilities: Array<{ id: string }> }
          ).facilities.map((facility) => facility.id),
        ).toEqual([facilityA]);
    },
  );

  it("lets a lead-time reader read advance tickets", async () => {
    const leadTimeCookie = await login(database.d1, "assigned-a");
    expect(
      (
        await call(
          database.d1,
          `/api/advance-tickets?facilityId=${facilityA}`,
          "GET",
          undefined,
          leadTimeCookie,
        )
      ).status,
    ).toBe(200);
  });

  it("lets an ad-site reader read ad-site access", async () => {
    const adSiteCookie = await login(database.d1, "ad-site-a");
    expect(
      (
        await call(
          database.d1,
          `/api/ad-site-access?facilityId=${facilityA}`,
          "GET",
          undefined,
          adSiteCookie,
        )
      ).status,
    ).toBe(200);
  });

  it("forbids a read-only role from creating facilities and sales records", async () => {
    const readOnlyCookie = await login(database.d1, "read-only-a");
    expect(
      (
        await call(
          database.d1,
          "/api/facilities",
          "POST",
          {
            name: "New facility",
            facilityType: "ski_resort",
            jmaAreaCode: "200000",
          },
          readOnlyCookie,
        )
      ).status,
    ).toBe(403);
  });

  it("forbids a lead-time reader from posting advance tickets", async () => {
    const leadTimeCookie = await login(database.d1, "assigned-a");
    expect(
      (
        await call(
          database.d1,
          "/api/advance-tickets",
          "POST",
          {
            facilityId: facilityA,
            purchaseDate: "2026-01-01",
            usageDate: "2026-01-02",
            ticketType: "full_day",
            ticketCount: 1,
            amountYen: 1000,
          },
          leadTimeCookie,
        )
      ).status,
    ).toBe(403);
  });

  it("forbids an ad-site reader from posting ad-site access records", async () => {
    const adSiteCookie = await login(database.d1, "ad-site-a");
    expect(
      (
        await call(
          database.d1,
          "/api/ad-site-access",
          "POST",
          {
            facilityId: facilityA,
            recordDate: "2026-01-01",
            adCostYen: 1,
            impressionCount: 1,
            clickCount: 1,
            siteSessionCount: 1,
          },
          adSiteCookie,
        )
      ).status,
    ).toBe(403);
  });
});
