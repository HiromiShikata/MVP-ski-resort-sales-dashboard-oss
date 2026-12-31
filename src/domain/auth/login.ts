import { verifyPassword } from "./password";
import type { Role } from "./permission";
import { createSessionToken, hashSessionToken } from "./session-token";

export const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;

export type AuthUser = { id: string; loginId: string; displayName: string; tenantId: string; tenantName: string; role: Role };

export type StoredAuthUser = AuthUser & { passwordHash: string };

export interface AuthSessionStore {
  findUserByLoginId(loginId: string): Promise<StoredAuthUser | null>;
  insertSession(session: { tokenHash: string; userId: string; createdAtIso: string; expiresAtIso: string }): Promise<void>;
  findUserBySessionTokenHash(tokenHash: string, nowIso: string): Promise<AuthUser | null>;
  deleteSession(tokenHash: string): Promise<void>;
}

export type LoginOutcome =
  | { kind: "succeeded"; sessionToken: string; expiresAtIso: string; user: AuthUser }
  | { kind: "invalid_credentials" };

export async function loginWithPassword(
  store: AuthSessionStore,
  input: { loginId: string; password: string },
  nowMs: number,
): Promise<LoginOutcome> {
  if (input.loginId.trim() === "" || input.password === "") return { kind: "invalid_credentials" };
  const user = await store.findUserByLoginId(input.loginId.trim());
  if (user === null) return { kind: "invalid_credentials" };
  const passwordMatches = await verifyPassword(input.password, user.passwordHash);
  if (!passwordMatches) return { kind: "invalid_credentials" };
  const sessionToken = createSessionToken();
  const createdAtIso = new Date(nowMs).toISOString();
  const expiresAtIso = new Date(nowMs + SESSION_LIFETIME_MS).toISOString();
  await store.insertSession({
    tokenHash: await hashSessionToken(sessionToken),
    userId: user.id,
    createdAtIso,
    expiresAtIso,
  });
  return { kind: "succeeded", sessionToken, expiresAtIso, user: { id: user.id, loginId: user.loginId, displayName: user.displayName, tenantId: user.tenantId, tenantName: user.tenantName, role: user.role } };
}
