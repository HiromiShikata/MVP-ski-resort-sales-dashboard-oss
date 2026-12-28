import { randomUUID } from "node:crypto";
import { hashPassword } from "../src/domain/auth/password.ts";

const [loginId, displayName] = process.argv.slice(2);
const password = process.env.USER_PASSWORD ?? "";
const tenantId = process.env.TENANT_ID ?? "";
const roleId = process.env.ROLE_ID ?? "";
if (!loginId || !displayName || password === "" || tenantId === "" || roleId === "" || !/^[A-Za-z0-9._-]+$/.test(loginId) || displayName.includes("'") || tenantId.includes("'") || roleId.includes("'")) {
  throw new Error("usage: USER_PASSWORD=... TENANT_ID=... ROLE_ID=... node scripts/create-user-sql.ts <loginId> <displayName>");
}
const passwordHash = await hashPassword(password);
const createdAtIso = new Date().toISOString();
console.log(
  `INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id) VALUES ('${randomUUID()}', '${loginId}', '${displayName}', '${passwordHash}', '${createdAtIso}', '${tenantId}', '${roleId}') ON CONFLICT(login_id) DO UPDATE SET display_name = excluded.display_name, password_hash = excluded.password_hash, tenant_id = excluded.tenant_id, role_id = excluded.role_id;`,
);
