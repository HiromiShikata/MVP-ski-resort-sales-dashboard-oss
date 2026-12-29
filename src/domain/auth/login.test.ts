import { describe, expect, it } from "vitest";
import { createLowIterationPasswordHash } from "../../test-support/password-hash-fixture";
import { hashSessionToken } from "./session-token";
import { AuthSessionStore, AuthUser, SESSION_LIFETIME_MS, StoredAuthUser, loginWithPassword } from "./login";
import type { Role } from "./permission";

const pw1HashOnce = createLowIterationPasswordHash("pw-1");

class InMemoryAuthSessionStore implements AuthSessionStore {
  readonly sessions = new Map<string, { userId: string; expiresAtIso: string }>();
  constructor(private readonly users: StoredAuthUser[]) {}
  async findUserByLoginId(loginId: string) {
    return this.users.find((user) => user.loginId === loginId) ?? null;
  }
  async insertSession(session: { tokenHash: string; userId: string; createdAtIso: string; expiresAtIso: string }) {
    this.sessions.set(session.tokenHash, { userId: session.userId, expiresAtIso: session.expiresAtIso });
  }
  async findUserBySessionTokenHash(tokenHash: string, nowIso: string): Promise<AuthUser | null> {
    const session = this.sessions.get(tokenHash);
    if (!session || session.expiresAtIso <= nowIso) return null;
    const user = this.users.find((candidate) => candidate.id === session.userId);
    return user ?? null;
  }
  async deleteSession(tokenHash: string) {
    this.sessions.delete(tokenHash);
  }
}

const NOW_MS = Date.UTC(2026, 11, 18, 6, 0, 0);
const SUPER_ADMIN_ROLE: Role = { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] };

function demoUser(passwordHash: string): StoredAuthUser {
  return { id: "u1", loginId: "demo", displayName: "Demo", tenantId: "tenant-operator", tenantName: "Example Operator", role: SUPER_ADMIN_ROLE, passwordHash };
}

describe("loginWithPassword", () => {
  it.each([
    { name: "unknown login id", loginId: "nobody", password: "pw-1", expected: "invalid_credentials" },
    { name: "wrong password", loginId: "demo", password: "wrong", expected: "invalid_credentials" },
    { name: "empty password", loginId: "demo", password: "", expected: "invalid_credentials" },
    { name: "blank login id", loginId: "   ", password: "pw-1", expected: "invalid_credentials" },
    { name: "correct credentials", loginId: "demo", password: "pw-1", expected: "succeeded" },
  ])("returns $expected for $name", async ({ loginId, password, expected }) => {
    const store = new InMemoryAuthSessionStore([
      demoUser(await pw1HashOnce),
    ]);
    const outcome = await loginWithPassword(store, { loginId, password }, NOW_MS);
    expect(outcome.kind).toBe(expected);
  });

  it("stores only the hash of a new session token that expires after the lifetime", async () => {
    const store = new InMemoryAuthSessionStore([
      demoUser(await pw1HashOnce),
    ]);
    const outcome = await loginWithPassword(store, { loginId: "demo", password: "pw-1" }, NOW_MS);
    if (outcome.kind !== "succeeded") throw new Error("expected success");
    expect(store.sessions.has(outcome.sessionToken)).toBe(false);
    expect(store.sessions.has(await hashSessionToken(outcome.sessionToken))).toBe(true);
    expect(new Date(outcome.expiresAtIso).getTime()).toBe(NOW_MS + SESSION_LIFETIME_MS);
  });

  it("returns the tenant identity and full role in the authenticated user", async () => {
    const store = new InMemoryAuthSessionStore([demoUser(await pw1HashOnce)]);
    const outcome = await loginWithPassword(store, { loginId: "demo", password: "pw-1" }, NOW_MS);

    expect(outcome.kind).toBe("succeeded");
    if (outcome.kind === "succeeded") {
      expect(outcome.user).toEqual({ id: "u1", loginId: "demo", displayName: "Demo", tenantId: "tenant-operator", tenantName: "Example Operator", role: SUPER_ADMIN_ROLE });
    }
  });
});
