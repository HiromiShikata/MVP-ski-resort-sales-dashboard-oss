import { validateTenantAssignmentInput } from "../../domain/account/tenant-assignment";
import type { AuthUser } from "../../domain/auth/login";
import { jsonResponse } from "../http/json-response";

type UnassignedAccountRow = { id: string; login_id: string; display_name: string; created_at: string };

export async function handleListUnassignedAccounts(database: D1Database, user: AuthUser): Promise<Response> {
  if (user.role.kind !== "super_admin") return jsonResponse({ error: "forbidden" }, 403);
  const rows = await database
    .prepare("SELECT id, login_id, display_name, created_at FROM users WHERE tenant_id IS NULL ORDER BY created_at ASC, id ASC")
    .all<UnassignedAccountRow>();
  return jsonResponse(
    {
      accounts: rows.results.map((row) => ({
        id: row.id,
        loginId: row.login_id,
        displayName: row.display_name,
        createdAt: row.created_at,
      })),
    },
    200,
  );
}

export async function handleAssignUnassignedAccount(
  request: Request,
  database: D1Database,
  user: AuthUser,
  userId: string,
): Promise<Response> {
  if (user.role.kind !== "super_admin") return jsonResponse({ error: "forbidden" }, 403);
  const body: unknown = await request.json().catch(() => null);
  const validation = validateTenantAssignmentInput(body);
  if (validation.kind === "invalid") return jsonResponse({ error: "invalid_request", messages: validation.errors }, 400);
  const { tenantId, roleId, facilityIds } = validation.input;
  const target = await database
    .prepare("SELECT id, login_id, display_name, tenant_id, created_at FROM users WHERE id = ?")
    .bind(userId)
    .first<UnassignedAccountRow & { tenant_id: string | null }>();
  if (target === null) return jsonResponse({ error: "not_found", messages: ["アカウントが見つかりません"] }, 404);
  if (target.tenant_id !== null) return jsonResponse({ error: "already_assigned", messages: ["このアカウントはすでに所属があります"] }, 409);
  const role = await database
    .prepare("SELECT id, name, kind FROM roles WHERE id = ? AND tenant_id = ?")
    .bind(roleId, tenantId)
    .first<{ id: string; name: string; kind: string }>();
  if (role === null) return jsonResponse({ error: "invalid_request", messages: ["ロールが存在しません"] }, 400);
  if (role.kind === "super_admin") return jsonResponse({ error: "forbidden" }, 403);
  if (facilityIds.length > 0) {
    const facilities = await database
      .prepare(`SELECT id FROM facilities WHERE tenant_id = ? AND id IN (${facilityIds.map(() => "?").join(",")})`)
      .bind(tenantId, ...facilityIds)
      .all<{ id: string }>();
    if (facilities.results.length !== facilityIds.length) {
      return jsonResponse({ error: "invalid_request", messages: ["登録されていない施設が含まれています"] }, 400);
    }
  }
  const update = await database
    .prepare("UPDATE users SET tenant_id = ?, role_id = ? WHERE id = ? AND tenant_id IS NULL")
    .bind(tenantId, role.id, userId)
    .run();
  if (update.meta.changes !== 1) return jsonResponse({ error: "already_assigned", messages: ["このアカウントはすでに所属があります"] }, 409);
  if (facilityIds.length > 0) {
    await database.batch(
      facilityIds.map((facilityId) =>
        database.prepare("INSERT INTO user_facility_assignments (user_id, facility_id) VALUES (?, ?)").bind(userId, facilityId),
      ),
    );
  }
  return jsonResponse(
    {
      account: {
        id: target.id,
        loginId: target.login_id,
        displayName: target.display_name,
        roleId: role.id,
        roleName: role.name,
        facilityIds,
        createdAt: target.created_at,
      },
    },
    200,
  );
}
