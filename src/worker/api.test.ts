import { screensNotReleased, type ScreenReleaseSettings } from "../domain/screen-release/screen-release";
import { describe, expect, it } from "vitest";
import { hashPassword } from "../domain/auth/password";
import { hashSessionToken } from "../domain/auth/session-token";
import type {
  AuthSessionStore,
  AuthUser,
  StoredAuthUser,
} from "../domain/auth/login";
import type { Role } from "../domain/auth/permission";
import { handleApiRequest, SESSION_COOKIE_NAME } from "./api";

class MemoryStore implements AuthSessionStore {
  readonly sessions = new Map<
    string,
    { userId: string; expiresAtIso: string }
  >();
  constructor(private readonly users: StoredAuthUser[]) {}
  async findUserByLoginId(loginId: string) {
    return this.users.find((user) => user.loginId === loginId) ?? null;
  }
  async insertSession(session: {
    tokenHash: string;
    userId: string;
    createdAtIso: string;
    expiresAtIso: string;
  }) {
    this.sessions.set(session.tokenHash, {
      userId: session.userId,
      expiresAtIso: session.expiresAtIso,
    });
  }
  async findUserBySessionTokenHash(
    tokenHash: string,
    nowIso: string,
  ): Promise<AuthUser | null> {
    const session = this.sessions.get(tokenHash);
    if (!session || session.expiresAtIso <= nowIso) return null;
    const user = this.users.find(
      (candidate) => candidate.id === session.userId,
    );
    return user
      ? {
          id: user.id,
          loginId: user.loginId,
          displayName: user.displayName,
          tenantId: user.tenantId,
          tenantName: user.tenantName,
          role: user.role,
        }
      : null;
  }
  async deleteSession(tokenHash: string) {
    this.sessions.delete(tokenHash);
  }
}

const NOW_MS = Date.UTC(2026, 11, 18, 6, 0, 0);

async function buildStore(): Promise<MemoryStore> {
  const role: Role = {
    id: "super_admin",
    name: "SuperAdmin",
    kind: "super_admin",
    facilityScope: "all",
    permissions: [],
  };
  return new MemoryStore([
    {
      id: "u1",
      loginId: "demo",
      displayName: "デモ",
      tenantId: "tenant-umino",
      tenantName: "海野制作株式会社",
      role,
      passwordHash: await hashPassword("pw-1"),
    },
  ]);
}

async function buildRoleStore(role: Role): Promise<MemoryStore> {
  return new MemoryStore([
    {
      id: "u1",
      loginId: "demo",
      displayName: "デモ",
      tenantId: "tenant-umino",
      tenantName: "海野制作株式会社",
      role,
      passwordHash: await hashPassword("pw-1"),
    },
  ]);
}

function loginRequest(body: unknown): Request {
  return new Request("https://example.test/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("auth api", () => {
  it.each([
    { name: "missing password", body: { loginId: "demo" }, status: 400 },
    {
      name: "wrong password",
      body: { loginId: "demo", password: "bad" },
      status: 401,
    },
    {
      name: "correct password",
      body: { loginId: "demo", password: "pw-1" },
      status: 200,
    },
  ])("login returns $status for $name", async ({ body, status }) => {
    const response = await handleApiRequest(
      loginRequest(body),
      "/api/auth/login",
      await buildStore(),
      NOW_MS,
    );
    expect(response.status).toBe(status);
  });

  it("sets an HttpOnly secure cookie scoped to the app path on login", async () => {
    const response = await handleApiRequest(
      loginRequest({ loginId: "demo", password: "pw-1" }),
      "/api/auth/login",
      await buildStore(),
      NOW_MS,
    );
    const cookie = response.headers.get("Set-Cookie") ?? "";
    expect(cookie).toMatch(
      new RegExp(`^${SESSION_COOKIE_NAME}=[A-Za-z0-9_-]+;`),
    );
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Max-Age=28800");
  });

  it("returns the user for a valid session cookie and 401 otherwise", async () => {
    const store = await buildStore();
    const login = await handleApiRequest(
      loginRequest({ loginId: "demo", password: "pw-1" }),
      "/api/auth/login",
      store,
      NOW_MS,
    );
    const token =
      /sid=([^;]+)/.exec(login.headers.get("Set-Cookie") ?? "")?.[1] ?? "";
    expect(await hashSessionToken(token)).toBeTruthy();
    const withCookie = new Request("https://example.test/api/auth/session", {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` },
    });
    const session = await handleApiRequest(
      withCookie,
      "/api/auth/session",
      store,
      NOW_MS,
    );
    expect(session.status).toBe(200);
    expect(await session.json()).toEqual({
      user: {
        releasedScreens: [],
        id: "u1",
        loginId: "demo",
        displayName: "デモ",
        tenantId: "tenant-umino",
        tenantName: "海野制作株式会社",
        role: {
          id: "super_admin",
          name: "SuperAdmin",
          kind: "super_admin",
          facilityScope: "all",
          permissions: [],
        },
      },
    });
    const anonymous = await handleApiRequest(
      new Request("https://example.test/api/auth/session"),
      "/api/auth/session",
      store,
      NOW_MS,
    );
    expect(anonymous.status).toBe(401);
  });

  it("removes the session on logout and returns 401 afterwards", async () => {
    const store = await buildStore();
    const login = await handleApiRequest(
      loginRequest({ loginId: "demo", password: "pw-1" }),
      "/api/auth/login",
      store,
      NOW_MS,
    );
    const token =
      /sid=([^;]+)/.exec(login.headers.get("Set-Cookie") ?? "")?.[1] ?? "";
    const logout = new Request("https://example.test/api/auth/logout", {
      method: "POST",
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` },
    });
    expect(
      (await handleApiRequest(logout, "/api/auth/logout", store, NOW_MS))
        .status,
    ).toBe(200);
    const after = new Request("https://example.test/api/auth/session", {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` },
    });
    expect(
      (await handleApiRequest(after, "/api/auth/session", store, NOW_MS))
        .status,
    ).toBe(401);
  });
});

describe("screen release switches in the auth responses", () => {
  it("lists the released screens in the login and session responses in both states", async () => {
    const cases: { settings: ScreenReleaseSettings; released: string[] }[] = [
      { settings: screensNotReleased, released: [] },
      { settings: { "season-pass-sales-plan": true, "area-visitor-forecast": true }, released: ["season-pass-sales-plan", "area-visitor-forecast"] },
    ];
    for (const { settings, released } of cases) {
      const store = await buildStore();
      const login = await handleApiRequest(
        loginRequest({ loginId: "demo", password: "pw-1" }),
        "/api/auth/login",
        store,
        NOW_MS,
        undefined,
        "",
        settings,
      );
      expect(((await login.json()) as { user: { releasedScreens: string[] } }).user.releasedScreens).toEqual(released);
      const token = /sid=([^;]+)/.exec(login.headers.get("Set-Cookie") ?? "")?.[1] ?? "";
      const session = await handleApiRequest(
        new Request("https://example.test/api/auth/session", { headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` } }),
        "/api/auth/session",
        store,
        NOW_MS,
        undefined,
        "",
        settings,
      );
      expect(((await session.json()) as { user: { releasedScreens: string[] } }).user.releasedScreens).toEqual(released);
    }
  });
});

describe("screen release and role gates on forecast APIs", () => {
  it.each([
    {
      description: "season pass API is refused when its screen is not released",
      path: "/api/market-ticket-price",
      role: { id: "super-admin", name: "Super Admin", kind: "super_admin", facilityScope: "all", permissions: [] },
      releasedScreens: screensNotReleased,
    },
    {
      description: "ticket tier sales API is refused when its screen is not released",
      path: "/api/ticket-tier-sales",
      role: { id: "super-admin", name: "Super Admin", kind: "super_admin", facilityScope: "all", permissions: [] },
      releasedScreens: screensNotReleased,
    },
    {
      description: "area visitor forecast API is refused when its screen is not released",
      path: "/api/area-visitor-forecast",
      role: { id: "super-admin", name: "Super Admin", kind: "super_admin", facilityScope: "all", permissions: [] },
      releasedScreens: screensNotReleased,
    },
    {
      description: "season pass API is refused for a role without permission",
      path: "/api/market-ticket-price",
      role: { id: "custom-none", name: "No Permission", kind: "custom", facilityScope: "all", permissions: [] },
      releasedScreens: { "season-pass-sales-plan": true, "area-visitor-forecast": true },
    },
    {
      description: "area visitor forecast API is refused for a role without permission",
      path: "/api/area-visitor-forecast",
      role: { id: "custom-none", name: "No Permission", kind: "custom", facilityScope: "all", permissions: [] },
      releasedScreens: { "season-pass-sales-plan": true, "area-visitor-forecast": true },
    },
  ] as const)("$description", async ({ path, role, releasedScreens }) => {
    const store = await buildRoleStore(role);
    const login = await handleApiRequest(
      loginRequest({ loginId: "demo", password: "pw-1" }),
      "/api/auth/login",
      store,
      NOW_MS,
      undefined,
      "",
      releasedScreens,
    );
    const token = /sid=([^;]+)/.exec(login.headers.get("Set-Cookie") ?? "")?.[1] ?? "";
    const response = await handleApiRequest(
      new Request(`https://example.test${path}`, {
        headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` },
      }),
      path,
      store,
      NOW_MS,
      undefined,
      "",
      releasedScreens,
    );
    expect(response.status).toBe(403);
  });
});
