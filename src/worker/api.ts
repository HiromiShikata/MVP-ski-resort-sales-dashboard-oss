import { loginWithPassword, type AuthSessionStore } from "../domain/auth/login";
import { hashSessionToken } from "../domain/auth/session-token";
import {
  releasedScreenKeys,
  screensNotReleased,
  type ScreenReleaseSettings,
} from "../domain/screen-release/screen-release";
import { APP_BASE_PATH } from "../shared/app-path";
import {
  areas,
  canGrantRole,
  isPermitted,
  type Permission,
  type Role,
} from "../domain/auth/permission";
import { D1UserFacilityAssignmentRepository } from "../adapter/d1/D1UserFacilityAssignmentRepository";
import {
  handleAssignUnassignedAccount,
  handleListUnassignedAccounts,
} from "./account/unassigned-accounts";

export const SESSION_COOKIE_NAME = "sid";

export async function handleApiRequest(
  request: Request,
  apiPath: string,
  store: AuthSessionStore,
  nowMs: number,
  database?: D1Database,
  superAdminLoginId = "",
  screenReleases: ScreenReleaseSettings = screensNotReleased,
): Promise<Response> {
  if (
    database !== undefined &&
    (apiPath === "/api/tenants" ||
      apiPath.startsWith("/api/roles") ||
      apiPath.startsWith("/api/accounts"))
  ) {
    return handleManagementRequest(
      request,
      apiPath,
      database,
      nowMs,
      superAdminLoginId,
    );
  }
  if (apiPath === "/api/auth/login" && request.method === "POST") {
    return handleLogin(request, store, nowMs, screenReleases);
  }
  if (apiPath === "/api/auth/session" && request.method === "GET") {
    return handleCurrentSession(request, store, nowMs, screenReleases);
  }
  if (apiPath === "/api/auth/logout" && request.method === "POST") {
    return handleLogout(request, store);
  }
  const forecastScreen = forecastScreenForApiPath(apiPath);
  if (forecastScreen !== null) {
    const user = await store.findUserBySessionTokenHash(
      await hashSessionToken(readCookie(request, SESSION_COOKIE_NAME) ?? ""),
      new Date(nowMs).toISOString(),
    );
    if (
      user === null ||
      screenReleases[forecastScreen] !== true ||
      !isPermitted(user.role, forecastScreen, "read")
    )
      return jsonResponse({ error: "forbidden" }, 403);
  }
  return jsonResponse({ error: "not_found" }, 404);
}

function forecastScreenForApiPath(
  apiPath: string,
): "season-pass-sales-plan" | "area-visitor-forecast" | null {
  if (
    apiPath === "/api/market-ticket-price" ||
    apiPath === "/api/ticket-tier-sales"
  )
    return "season-pass-sales-plan";
  if (apiPath === "/api/area-visitor-forecast") return "area-visitor-forecast";
  return null;
}

async function handleManagementRequest(
  request: Request,
  apiPath: string,
  database: D1Database,
  nowMs: number,
  superAdminLoginId: string,
): Promise<Response> {
  const user = await new (
    await import("../adapter/d1/D1AuthSessionStore")
  ).D1AuthSessionStore(database, superAdminLoginId).findUserBySessionTokenHash(
    await hashSessionToken(readCookie(request, SESSION_COOKIE_NAME) ?? ""),
    new Date(nowMs).toISOString(),
  );
  if (user === null)
    return jsonResponse(
      { error: "unauthenticated", messages: ["ログインしてください"] },
      401,
    );
  const superAdmin = user.role.kind === "super_admin";
  const requestedTenantId = new URL(request.url).searchParams.get("tenantId");
  const tenantId = superAdmin
    ? (requestedTenantId ?? user.tenantId)
    : user.tenantId;
  if (
    requestedTenantId !== null &&
    !superAdmin &&
    requestedTenantId !== user.tenantId
  )
    return jsonResponse({ error: "forbidden" }, 403);
  if (apiPath === "/api/tenants") {
    if (!superAdmin) return jsonResponse({ error: "forbidden" }, 403);
    if (request.method === "GET")
      return rowsResponse(
        database,
        "SELECT id, name FROM tenants ORDER BY CASE WHEN id = 'tenant-umino' THEN 0 ELSE 1 END, created_at ASC, id ASC",
        "tenants",
      );
    if (request.method === "POST") {
      const body = (await request.json().catch(() => null)) as {
        name?: unknown;
      } | null;
      if (typeof body?.name !== "string" || body.name.trim() === "")
        return invalidManagement(["テナント名を入力してください"]);
      const id = crypto.randomUUID();
      await database.batch([
        database
          .prepare(
            "INSERT INTO tenants (id, name, created_at) VALUES (?, ?, ?)",
          )
          .bind(id, body.name.trim(), new Date(nowMs).toISOString()),
        database
          .prepare(
            "INSERT INTO roles (id, tenant_id, name, kind, facility_scope) VALUES (?, ?, 'Owner', 'owner', 'all')",
          )
          .bind(`role-owner-${id}`, id),
      ]);
      return jsonResponse({ tenant: { id, name: body.name.trim() } }, 201);
    }
  }
  if (apiPath.startsWith("/api/roles"))
    return handleRoleManagement(request, apiPath, database, user, tenantId);
  if (apiPath === "/api/accounts")
    return handleAccountManagement(request, database, user, tenantId, nowMs);
  if (apiPath === "/api/accounts/unassigned" && request.method === "GET")
    return handleListUnassignedAccounts(database, user);
  const assignment = /^\/api\/accounts\/([^/]+)\/assignment$/.exec(apiPath);
  if (assignment !== null && request.method === "POST")
    return handleAssignUnassignedAccount(
      request,
      database,
      user,
      decodeURIComponent(assignment[1] ?? ""),
    );
  return jsonResponse({ error: "not_found" }, 404);
}

async function handleRoleManagement(
  request: Request,
  apiPath: string,
  database: D1Database,
  user: NonNullable<
    Awaited<
      ReturnType<
        typeof import("./session/find-authenticated-user").findAuthenticatedUser
      >
    >
  >,
  tenantId: string,
): Promise<Response> {
  const id = apiPath.split("/")[3] ?? null;
  const canRead =
    isPermitted(user.role, "permission-management", "read") ||
    isPermitted(user.role, "account-issuance", "read");
  if (request.method === "GET") {
    if (!canRead) return jsonResponse({ error: "forbidden" }, 403);
    const rows = await database
      .prepare(
        "SELECT id, tenant_id, name, kind, facility_scope FROM roles WHERE tenant_id = ? AND kind <> 'super_admin' ORDER BY name ASC, id ASC",
      )
      .bind(tenantId)
      .all<{
        id: string;
        tenant_id: string;
        name: string;
        kind: "owner" | "custom";
        facility_scope: "all" | "assigned";
      }>();
    return jsonResponse(
      {
        roles: await Promise.all(
          rows.results.map((row) => roleFromRow(database, row)),
        ),
      },
      200,
    );
  }
  if (!isPermitted(user.role, "permission-management", "write"))
    return jsonResponse({ error: "forbidden" }, 403);
  const body =
    request.method === "DELETE"
      ? null
      : ((await request.json().catch(() => null)) as {
          name?: unknown;
          facilityScope?: unknown;
          permissions?: unknown;
          tenantId?: unknown;
        } | null);
  const roleName =
    typeof body?.name === "string" && body.name.trim() !== ""
      ? body.name.trim()
      : null;
  const permissions = parsePermissions(body?.permissions);
  const facilityScope =
    body?.facilityScope === "all" || body?.facilityScope === "assigned"
      ? body.facilityScope
      : null;
  if (
    request.method !== "DELETE" &&
    (roleName === null || facilityScope === null || permissions === null)
  )
    return invalidManagement(["ロールの情報が正しくありません"]);
  const targetTenant =
    user.role.kind === "super_admin" && typeof body?.tenantId === "string"
      ? body.tenantId
      : tenantId;
  if (request.method === "POST") {
    const role: Role = {
      id: crypto.randomUUID(),
      name: roleName!,
      kind: "custom",
      facilityScope: facilityScope!,
      permissions: permissions!,
    };
    if (!canGrantRole(user.role, role))
      return jsonResponse({ error: "forbidden" }, 403);
    await database
      .prepare(
        "INSERT INTO roles (id, tenant_id, name, kind, facility_scope) VALUES (?, ?, ?, 'custom', ?)",
      )
      .bind(role.id, targetTenant, role.name, role.facilityScope)
      .run();
    await insertPermissions(database, role);
    return jsonResponse({ role }, 201);
  }
  if (id === null) return jsonResponse({ error: "not_found" }, 404);
  const row = await database
    .prepare(
      "SELECT id, tenant_id, name, kind, facility_scope FROM roles WHERE id = ? AND tenant_id = ?",
    )
    .bind(id, tenantId)
    .first<{
      id: string;
      tenant_id: string;
      name: string;
      kind: "super_admin" | "owner" | "custom";
      facility_scope: "all" | "assigned";
    }>();
  if (row === null) return jsonResponse({ error: "not_found" }, 404);
  if (row.kind !== "custom") return jsonResponse({ error: "forbidden" }, 403);
  const role: Role = {
    id,
    name: body?.name?.toString() ?? row.name,
    kind: "custom",
    facilityScope: facilityScope ?? row.facility_scope,
    permissions: permissions ?? [],
  };
  if (!canGrantRole(user.role, role))
    return jsonResponse({ error: "forbidden" }, 403);
  if (request.method === "PUT") {
    await database.batch([
      database
        .prepare("UPDATE roles SET name = ?, facility_scope = ? WHERE id = ?")
        .bind(role.name, role.facilityScope, id),
      database
        .prepare("DELETE FROM role_permissions WHERE role_id = ?")
        .bind(id),
    ]);
    await insertPermissions(database, role);
    return jsonResponse({ role }, 200);
  }
  if (request.method === "DELETE") {
    const inUse = await database
      .prepare("SELECT 1 FROM users WHERE role_id = ? LIMIT 1")
      .bind(id)
      .first();
    if (inUse !== null) return jsonResponse({ error: "role_in_use" }, 409);
    await database.prepare("DELETE FROM roles WHERE id = ?").bind(id).run();
    return new Response(null, { status: 204 });
  }
  return jsonResponse({ error: "not_found" }, 404);
}

async function handleAccountManagement(
  request: Request,
  database: D1Database,
  user: NonNullable<
    Awaited<
      ReturnType<
        typeof import("./session/find-authenticated-user").findAuthenticatedUser
      >
    >
  >,
  tenantId: string,
  nowMs: number,
): Promise<Response> {
  if (request.method === "GET") {
    if (!isPermitted(user.role, "account-issuance", "read"))
      return jsonResponse({ error: "forbidden" }, 403);
    const rows = await database
      .prepare(
        "SELECT users.id, users.login_id, users.display_name, users.role_id, roles.name AS role_name, users.created_at FROM users JOIN roles ON roles.id = users.role_id WHERE users.tenant_id = ? ORDER BY users.created_at ASC",
      )
      .bind(tenantId)
      .all<{
        id: string;
        login_id: string;
        display_name: string;
        role_id: string;
        role_name: string;
        created_at: string;
      }>();
    const assignments = new D1UserFacilityAssignmentRepository(database);
    return jsonResponse(
      {
        accounts: await Promise.all(
          rows.results.map(async (row) => ({
            id: row.id,
            loginId: row.login_id,
            displayName: row.display_name,
            roleId: row.role_id,
            roleName: row.role_name,
            facilityIds: await assignments.findAssignedFacilityIds(row.id),
            createdAt: row.created_at,
          })),
        ),
      },
      200,
    );
  }
  if (
    request.method !== "POST" ||
    !isPermitted(user.role, "account-issuance", "write")
  )
    return jsonResponse({ error: "forbidden" }, 403);
  const body = (await request.json().catch(() => null)) as {
    loginId?: unknown;
    displayName?: unknown;
    roleId?: unknown;
    facilityIds?: unknown;
    tenantId?: unknown;
  } | null;
  const targetTenant =
    user.role.kind === "super_admin" && typeof body?.tenantId === "string"
      ? body.tenantId
      : tenantId;
  if (
    typeof body?.loginId !== "string" ||
    typeof body.displayName !== "string" ||
    typeof body.roleId !== "string" ||
    !Array.isArray(body.facilityIds) ||
    !body.facilityIds.every((id) => typeof id === "string")
  )
    return invalidManagement(["アカウントの情報が正しくありません"]);
  const roleRow = await database
    .prepare(
      "SELECT id, name, kind, facility_scope FROM roles WHERE id = ? AND tenant_id = ?",
    )
    .bind(body.roleId, targetTenant)
    .first<{
      id: string;
      name: string;
      kind: "owner" | "custom";
      facility_scope: "all" | "assigned";
    }>();
  if (roleRow === null) return invalidManagement(["ロールが存在しません"]);
  const role = await roleFromRow(database, {
    ...roleRow,
    tenant_id: targetTenant,
  });
  if (!canGrantRole(user.role, role))
    return jsonResponse({ error: "forbidden" }, 403);
  const taken = await database
    .prepare("SELECT 1 FROM users WHERE login_id = ?")
    .bind(body.loginId)
    .first();
  if (taken !== null) return jsonResponse({ error: "login_id_taken" }, 409);
  const password = `P${crypto.randomUUID().replaceAll("-", "").slice(0, 15)}`;
  const { hashPassword } = await import("../domain/auth/password");
  const id = crypto.randomUUID();
  const facilities = await database
    .prepare(
      `SELECT id FROM facilities WHERE tenant_id = ? AND id IN (${body.facilityIds.map(() => "?").join(",") || "NULL"})`,
    )
    .bind(targetTenant, ...body.facilityIds)
    .all<{ id: string }>();
  if (facilities.results.length !== body.facilityIds.length)
    return invalidManagement(["登録されていない施設が含まれています"]);
  await database.batch([
    database
      .prepare(
        "INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(
        id,
        body.loginId,
        body.displayName,
        await hashPassword(password),
        new Date(nowMs).toISOString(),
        targetTenant,
        role.id,
      ),
    ...body.facilityIds.map((facilityId) =>
      database
        .prepare(
          "INSERT INTO user_facility_assignments (user_id, facility_id) SELECT ?, id FROM facilities WHERE id = ? AND tenant_id = ?",
        )
        .bind(id, facilityId, targetTenant),
    ),
  ]);
  return jsonResponse(
    {
      account: {
        id,
        loginId: body.loginId,
        displayName: body.displayName,
        roleId: role.id,
        roleName: role.name,
        facilityIds: body.facilityIds,
        createdAt: new Date(nowMs).toISOString(),
      },
      initialPassword: password,
    },
    201,
  );
}

async function roleFromRow(
  database: D1Database,
  row: {
    id: string;
    tenant_id: string;
    name: string;
    kind: "owner" | "custom";
    facility_scope: "all" | "assigned";
  },
): Promise<Role> {
  const permissions = await database
    .prepare("SELECT area, operation FROM role_permissions WHERE role_id = ?")
    .bind(row.id)
    .all<Permission>();
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    facilityScope: row.facility_scope,
    permissions: permissions.results,
  };
}
function parsePermissions(value: unknown): Permission[] | null {
  if (!Array.isArray(value)) return null;
  return value.every(
    (permission) =>
      typeof permission === "object" &&
      permission !== null &&
      areas.includes((permission as Permission).area) &&
      ((permission as Permission).operation === "read" ||
        (permission as Permission).operation === "write"),
  )
    ? (value as Permission[])
    : null;
}
async function insertPermissions(
  database: D1Database,
  role: Role,
): Promise<void> {
  if (role.permissions.length === 0) return;
  await database.batch(
    role.permissions.map((permission) =>
      database
        .prepare(
          "INSERT INTO role_permissions (role_id, area, operation) VALUES (?, ?, ?)",
        )
        .bind(role.id, permission.area, permission.operation),
    ),
  );
}
async function rowsResponse(
  database: D1Database,
  query: string,
  key: string,
): Promise<Response> {
  const result = await database.prepare(query).all();
  return jsonResponse({ [key]: result.results }, 200);
}
function invalidManagement(messages: string[]): Response {
  return jsonResponse({ error: "invalid_request", messages }, 400);
}

async function handleLogin(
  request: Request,
  store: AuthSessionStore,
  nowMs: number,
  screenReleases: ScreenReleaseSettings,
): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const loginId = readStringField(body, "loginId");
  const password = readStringField(body, "password");
  if (loginId === null || password === null) {
    return jsonResponse({ error: "invalid_request" }, 400);
  }
  const outcome = await loginWithPassword(store, { loginId, password }, nowMs);
  if (outcome.kind === "invalid_credentials") {
    return jsonResponse({ error: "invalid_credentials" }, 401);
  }
  return jsonResponse(
    { user: { ...outcome.user, releasedScreens: releasedScreenKeys(screenReleases) } },
    200,
    {
    "Set-Cookie": sessionCookie(
      outcome.sessionToken,
      Math.floor((Date.parse(outcome.expiresAtIso) - nowMs) / 1000),
    ),
    },
  );
}

async function handleCurrentSession(
  request: Request,
  store: AuthSessionStore,
  nowMs: number,
  screenReleases: ScreenReleaseSettings,
): Promise<Response> {
  const token = readCookie(request, SESSION_COOKIE_NAME);
  if (token === null) return jsonResponse({ error: "unauthenticated" }, 401);
  const user = await store.findUserBySessionTokenHash(
    await hashSessionToken(token),
    new Date(nowMs).toISOString(),
  );
  if (user === null) return jsonResponse({ error: "unauthenticated" }, 401);
  return jsonResponse(
    { user: { ...user, releasedScreens: releasedScreenKeys(screenReleases) } },
    200,
  );
}

async function handleLogout(
  request: Request,
  store: AuthSessionStore,
): Promise<Response> {
  const token = readCookie(request, SESSION_COOKIE_NAME);
  if (token !== null) {
    await store.deleteSession(await hashSessionToken(token));
  }
  return jsonResponse({ ok: true }, 200, {
    "Set-Cookie": sessionCookie("", 0),
  });
}

function sessionCookie(value: string, maxAgeSeconds: number): string {
  return `${SESSION_COOKIE_NAME}=${value}; Path=${APP_BASE_PATH}; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Strict`;
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (header === null) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name && rest.length > 0) return rest.join("=");
  }
  return null;
}

function readStringField(body: unknown, field: string): string | null {
  if (typeof body !== "object" || body === null) return null;
  const value = (body as Record<string, unknown>)[field];
  return typeof value === "string" ? value : null;
}

function jsonResponse(
  body: unknown,
  status: number,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}
