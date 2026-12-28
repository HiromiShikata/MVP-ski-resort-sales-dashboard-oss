import type {
  AuthSessionStore,
  AuthUser,
  StoredAuthUser,
} from "../../domain/auth/login";
import { areas, type Role } from "../../domain/auth/permission";

type UserRow = {
  id: string;
  login_id: string;
  display_name: string;
  password_hash: string;
  tenant_id: string | null;
  tenant_name: string | null;
  role_id: string | null;
  role_name: string | null;
  role_kind: Role["kind"] | null;
  facility_scope: Role["facilityScope"] | null;
};

export class D1AuthSessionStore implements AuthSessionStore {
  constructor(
    private readonly database: D1Database,
    private readonly superAdminLoginId = "",
  ) {}

  async findUserByLoginId(loginId: string): Promise<StoredAuthUser | null> {
    const row = await this.database
      .prepare(
        "SELECT users.id, users.login_id, users.display_name, users.password_hash, users.tenant_id, tenants.name AS tenant_name, roles.id AS role_id, roles.name AS role_name, roles.kind AS role_kind, roles.facility_scope FROM users LEFT JOIN tenants ON tenants.id = users.tenant_id LEFT JOIN roles ON roles.id = users.role_id WHERE users.login_id = ?",
      )
      .bind(loginId)
      .first<UserRow>();
    if (row === null) return null;
    const role = await this.roleForRow(row);
    return {
      id: row.id,
      loginId: row.login_id,
      displayName: row.display_name,
      tenantId: row.tenant_id ?? "",
      tenantName: row.tenant_name ?? "",
      role,
      passwordHash: row.password_hash,
    };
  }

  async insertSession(session: {
    tokenHash: string;
    userId: string;
    createdAtIso: string;
    expiresAtIso: string;
  }): Promise<void> {
    await this.database
      .prepare(
        "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
      )
      .bind(
        session.tokenHash,
        session.userId,
        session.createdAtIso,
        session.expiresAtIso,
      )
      .run();
  }

  async findUserBySessionTokenHash(
    tokenHash: string,
    nowIso: string,
  ): Promise<AuthUser | null> {
    const row = await this.database
      .prepare(
        "SELECT users.id, users.login_id, users.display_name, users.password_hash, users.tenant_id, tenants.name AS tenant_name, roles.id AS role_id, roles.name AS role_name, roles.kind AS role_kind, roles.facility_scope FROM sessions JOIN users ON users.id = sessions.user_id LEFT JOIN tenants ON tenants.id = users.tenant_id LEFT JOIN roles ON roles.id = users.role_id WHERE sessions.token_hash = ? AND sessions.expires_at > ?",
      )
      .bind(tokenHash, nowIso)
      .first<UserRow>();
    if (row === null) return null;
    return {
      id: row.id,
      loginId: row.login_id,
      displayName: row.display_name,
      tenantId: row.tenant_id ?? "",
      tenantName: row.tenant_name ?? "",
      role: await this.roleForRow(row),
    };
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.database
      .prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(tokenHash)
      .run();
  }

  private async roleForRow(row: UserRow): Promise<Role> {
    if (
      row.login_id === this.superAdminLoginId &&
      this.superAdminLoginId !== ""
    )
      return {
        id: "super_admin",
        name: "SuperAdmin",
        kind: "super_admin",
        facilityScope: "all",
        permissions: areas.flatMap((area) => [
          { area, operation: "read" as const },
          { area, operation: "write" as const },
        ]),
      };
    if (
      row.role_id === null ||
      row.role_kind === null ||
      row.role_name === null ||
      row.facility_scope === null
    )
      return {
        id: "",
        name: "",
        kind: "custom",
        facilityScope: "assigned",
        permissions: [],
      };
    const result = await this.database
      .prepare("SELECT area, operation FROM role_permissions WHERE role_id = ?")
      .bind(row.role_id)
      .all<Role["permissions"][number]>();
    return {
      id: row.role_id,
      name: row.role_name,
      kind: row.role_kind,
      facilityScope: row.facility_scope,
      permissions: result.results,
    };
  }
}
