import type { AccountRepository, IssuedAccount } from "../../domain/account/account-issuance";

/** Stores the user and its facility assignments in one batch so a half-created account is never left behind. */
export class D1AccountRepository implements AccountRepository {
  constructor(private readonly database: D1Database) {}

  async findByLoginId(loginId: string): Promise<{ id: string } | null> {
    const row = await this.database.prepare("SELECT id FROM users WHERE login_id = ?").bind(loginId).first<{ id: string }>();
    return row ?? null;
  }

  async insert(account: IssuedAccount & { tenantId: string }, passwordHash: string): Promise<void> {
    await this.database.batch([
      this.database
        .prepare("INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(account.id, account.loginId, account.displayName, passwordHash, account.createdAtIso, account.tenantId, account.roleId),
      ...account.facilityIds.map((facilityId) =>
        this.database.prepare("INSERT INTO user_facility_assignments (user_id, facility_id) VALUES (?, ?)").bind(account.id, facilityId),
      ),
    ]);
  }
}
