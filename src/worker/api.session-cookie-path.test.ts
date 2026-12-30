import { afterEach, describe, expect, it, vi } from "vitest";
import { createLowIterationPasswordHash } from "../test-support/password-hash-fixture";
import type { AuthSessionStore, AuthUser, StoredAuthUser } from "../domain/auth/login";
import type { Role } from "../domain/auth/permission";

class MemoryStore implements AuthSessionStore {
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
    return user ? { id: user.id, loginId: user.loginId, displayName: user.displayName, tenantId: user.tenantId, tenantName: user.tenantName, role: user.role } : null;
  }
  async deleteSession(tokenHash: string) {
    this.sessions.delete(tokenHash);
  }
}

const NOW_MS = Date.UTC(2026, 11, 18, 6, 0, 0);
const DEMO_ROLE: Role = { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] };
const DEMO_USER: AuthUser = { id: "u1", loginId: "demo", displayName: "デモ", tenantId: "tenant-umino", tenantName: "Example Operator", role: DEMO_ROLE };
const demoPasswordHashOnce = createLowIterationPasswordHash("pw-1");
const PROTOTYPE_APP_PATH = "/00000000-0000-4000-8000-000000000000";

async function loadApiForBuild(saasBuild: boolean) {
  vi.stubGlobal("__SAAS_BUILD__", saasBuild);
  vi.resetModules();
  return import("./api");
}

async function buildStore(): Promise<MemoryStore> {
  return new MemoryStore([{ ...DEMO_USER, passwordHash: await demoPasswordHashOnce }]);
}

function jsonRequest(method: string, path: string, body: unknown, cookie?: string): Request {
  return new Request(`https://example.test${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie === undefined ? {} : { Cookie: `sid=${cookie}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("session cookie path", () => {
  it.each([
    { name: "SaaS build", saasBuild: true, expectedPath: "/" },
    { name: "flag-unset prototype build", saasBuild: false, expectedPath: PROTOTYPE_APP_PATH },
  ])("login sets Path=$expectedPath for the $name", async ({ saasBuild, expectedPath }) => {
    const { handleApiRequest, SESSION_COOKIE_NAME } = await loadApiForBuild(saasBuild);
    const store = await buildStore();
    const response = await handleApiRequest(jsonRequest("POST", "/api/auth/login", { loginId: "demo", password: "pw-1" }), "/api/auth/login", store, NOW_MS);

    expect(response.status).toBe(200);
    expect(response.headers.get("Set-Cookie")).toMatch(
      new RegExp(`^${SESSION_COOKIE_NAME}=[A-Za-z0-9_-]+; Path=${expectedPath}; Max-Age=28800; HttpOnly; Secure; SameSite=Strict$`),
    );
  });

  it.each([
    { name: "SaaS build", saasBuild: true, expectedPath: "/" },
    { name: "flag-unset prototype build", saasBuild: false, expectedPath: PROTOTYPE_APP_PATH },
  ])("logout clears the cookie at Path=$expectedPath for the $name", async ({ saasBuild, expectedPath }) => {
    const { handleApiRequest, SESSION_COOKIE_NAME } = await loadApiForBuild(saasBuild);
    const store = await buildStore();
    const response = await handleApiRequest(jsonRequest("POST", "/api/auth/logout", undefined, "unknown-token"), "/api/auth/logout", store, NOW_MS);

    expect(response.headers.get("Set-Cookie")).toBe(`${SESSION_COOKIE_NAME}=; Path=${expectedPath}; Max-Age=0; HttpOnly; Secure; SameSite=Strict`);
  });
});
