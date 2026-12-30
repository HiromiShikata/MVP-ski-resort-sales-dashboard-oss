import { describe, expect, it } from "vitest";
import { hashPassword } from "../domain/auth/password";
import type { AuthSessionStore, AuthUser, StoredAuthUser } from "../domain/auth/login";
import type { Role } from "../domain/auth/permission";
import { handleApiRequest, SESSION_COOKIE_NAME } from "./api";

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
const DEMO_USER: AuthUser = { id: "u1", loginId: "demo", displayName: "デモ", tenantId: "tenant-umino", tenantName: "海野制作株式会社", role: DEMO_ROLE };

async function buildStore(): Promise<MemoryStore> {
  return new MemoryStore([{ ...DEMO_USER, passwordHash: await hashPassword("pw-1") }]);
}

function jsonRequest(method: string, path: string, body: unknown, cookie?: string): Request {
  return new Request(`https://example.test${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie === undefined ? {} : { Cookie: `${SESSION_COOKIE_NAME}=${cookie}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function tokenFrom(response: Response): string {
  return /sid=([^;]+)/.exec(response.headers.get("Set-Cookie") ?? "")?.[1] ?? "";
}

describe("auth api contract", () => {
  it("does not expose the removed permissions endpoint", async () => {
    const response = await handleApiRequest(jsonRequest("GET", "/api/permissions", undefined), "/api/permissions", await buildStore(), NOW_MS);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "not_found" });
  });

  it("POST /api/auth/login returns the documented status and body for each outcome", async () => {
    const store = await buildStore();
    const screenReleases = { registrationGuidanceReleased: true } as Parameters<typeof handleApiRequest>[6];
    const cases = [
      { name: "missing password", body: { loginId: "demo" }, status: 400, json: { error: "invalid_request" } },
      { name: "wrong password", body: { loginId: "demo", password: "bad" }, status: 401, json: { error: "invalid_credentials" } },
      { name: "correct credentials", body: { loginId: "demo", password: "pw-1" }, status: 200, json: { user: { ...DEMO_USER, releasedScreens: [], registrationGuidanceReleased: true } } },
    ];
    for (const testCase of cases) {
      const response = await handleApiRequest(jsonRequest("POST", "/api/auth/login", testCase.body), "/api/auth/login", store, NOW_MS, undefined, "", screenReleases);
      expect(response.status, testCase.name).toBe(testCase.status);
      expect(response.headers.get("Content-Type"), testCase.name).toBe("application/json; charset=utf-8");
      expect(await response.json(), testCase.name).toEqual(testCase.json);
    }
  });

  it("POST /api/auth/login sets the session cookie with the documented attributes", async () => {
    const store = await buildStore();
    const response = await handleApiRequest(jsonRequest("POST", "/api/auth/login", { loginId: "demo", password: "pw-1" }), "/api/auth/login", store, NOW_MS);
    expect(response.headers.get("Set-Cookie")).toMatch(
      new RegExp(`^${SESSION_COOKIE_NAME}=[A-Za-z0-9_-]+; Path=/00000000-0000-4000-8000-000000000000; Max-Age=28800; HttpOnly; Secure; SameSite=Strict$`),
    );
  });

  it.each([
    { name: "off by default", screenReleases: {} as Parameters<typeof handleApiRequest>[6], expected: false },
    { name: "on", screenReleases: { registrationGuidanceReleased: true } as Parameters<typeof handleApiRequest>[6], expected: true },
  ])("POST /api/auth/login delivers registrationGuidanceReleased=$expected ($name)", async ({ screenReleases, expected }) => {
    const response = await handleApiRequest(jsonRequest("POST", "/api/auth/login", { loginId: "demo", password: "pw-1" }), "/api/auth/login", await buildStore(), NOW_MS, undefined, "", screenReleases);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { user: { registrationGuidanceReleased: boolean } };
    expect(body.user.registrationGuidanceReleased).toBe(expected);
  });

  it("GET /api/auth/session returns 401 without a cookie and 200 with the user for a valid session", async () => {
    const store = await buildStore();
    const screenReleases = { registrationGuidanceReleased: true } as Parameters<typeof handleApiRequest>[6];
    const anonymous = await handleApiRequest(jsonRequest("GET", "/api/auth/session", undefined), "/api/auth/session", store, NOW_MS);
    expect(anonymous.status).toBe(401);
    expect(await anonymous.json()).toEqual({ error: "unauthenticated" });

    const login = await handleApiRequest(jsonRequest("POST", "/api/auth/login", { loginId: "demo", password: "pw-1" }), "/api/auth/login", store, NOW_MS, undefined, "", screenReleases);
    const session = await handleApiRequest(jsonRequest("GET", "/api/auth/session", undefined, tokenFrom(login)), "/api/auth/session", store, NOW_MS, undefined, "", screenReleases);
    expect(session.status).toBe(200);
    expect(await session.json()).toEqual({ user: { ...DEMO_USER, releasedScreens: [], registrationGuidanceReleased: true } });
  });

  it("GET /api/auth/session returns 401 for a token whose session has expired", async () => {
    const store = await buildStore();
    const login = await handleApiRequest(jsonRequest("POST", "/api/auth/login", { loginId: "demo", password: "pw-1" }), "/api/auth/login", store, NOW_MS);
    const expiredNowMs = NOW_MS + 9 * 60 * 60 * 1000;
    const session = await handleApiRequest(jsonRequest("GET", "/api/auth/session", undefined, tokenFrom(login)), "/api/auth/session", store, expiredNowMs);
    expect(session.status).toBe(401);
    expect(await session.json()).toEqual({ error: "unauthenticated" });
  });

  it("POST /api/auth/logout returns { ok: true }, expires the cookie and invalidates the session", async () => {
    const store = await buildStore();
    const login = await handleApiRequest(jsonRequest("POST", "/api/auth/login", { loginId: "demo", password: "pw-1" }), "/api/auth/login", store, NOW_MS);
    const token = tokenFrom(login);
    const logout = await handleApiRequest(jsonRequest("POST", "/api/auth/logout", undefined, token), "/api/auth/logout", store, NOW_MS);
    expect(logout.status).toBe(200);
    expect(await logout.json()).toEqual({ ok: true });
    expect(logout.headers.get("Set-Cookie")).toContain(`${SESSION_COOKIE_NAME}=; Path=`);
    expect(logout.headers.get("Set-Cookie")).toContain("Max-Age=0");
    const session = await handleApiRequest(jsonRequest("GET", "/api/auth/session", undefined, token), "/api/auth/session", store, NOW_MS);
    expect(session.status).toBe(401);
  });

  it("an unknown auth path returns 404 with the not_found error body", async () => {
    const response = await handleApiRequest(jsonRequest("GET", "/api/auth/unknown", undefined), "/api/auth/unknown", await buildStore(), NOW_MS);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "not_found" });
  });
});
