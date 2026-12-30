import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "../../domain/auth/permission";
import type { ReleasableScreenKey } from "../../domain/screen-release/screen-release";
import { APP_BASE_PATH } from "../../shared/app-path";
import { HomePage } from "./index";

const roles = {
  superAdmin: {
    id: "role-super-admin",
    name: "管理者",
    kind: "super_admin",
    facilityScope: "all",
    permissions: [],
  } satisfies Role,
  owner: {
    id: "role-owner",
    name: "所有者",
    kind: "owner",
    facilityScope: "all",
    permissions: [],
  } satisfies Role,
  accountOnly: {
    id: "role-account",
    name: "アカウント担当",
    kind: "custom",
    facilityScope: "assigned",
    permissions: [{ area: "account-issuance", operation: "read" }],
  } satisfies Role,
  empty: {
    id: "role-empty",
    name: "担当者",
    kind: "custom",
    facilityScope: "assigned",
    permissions: [],
  } satisfies Role,
};

function user(role?: Role) {
  return { id: "user-1", loginId: "login-1", displayName: "利用者", role };
}

const releasedScreens: ReleasableScreenKey[] = ["season-pass-sales-plan"];

function renderHome(role: Role | undefined, path = `${APP_BASE_PATH}/`) {
  window.history.replaceState({}, "", path);
  return render(<HomePage user={user(role)} onLoggedOut={() => undefined} />);
}

beforeEach(() => {
  window.history.replaceState({}, "", `${APP_BASE_PATH}/`);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal(
    "fetch",
    vi.fn((input) => {
      const url = String(input);
      if (url.includes("/api/facilities")) return Promise.resolve(new Response(JSON.stringify({ facilities: [] })));
      if (url.includes("/api/tenants")) return Promise.resolve(new Response(JSON.stringify({ tenants: [] })));
      if (url.includes("/api/accounts")) return Promise.resolve(new Response(JSON.stringify({ accounts: [] })));
      if (url.includes("/api/roles")) return Promise.resolve(new Response(JSON.stringify({ roles: [] })));
      return Promise.resolve(new Response(JSON.stringify({}), { status: 404 }));
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("HomePage settings access", () => {
  it.each([
    { name: "super admin", role: roles.superAdmin, visible: true },
    { name: "owner", role: roles.owner, visible: true },
    { name: "custom role with one readable area", role: roles.accountOnly, visible: true },
    { name: "custom role with no readable area", role: roles.empty, visible: false },
    { name: "missing role", role: undefined, visible: false },
  ])("shows the settings sidebar entry exactly when $name can read a settings area", ({ role, visible }) => {
    renderHome(role);
    expect(screen.queryByRole("button", { name: "設定" }) !== null).toBe(visible);
  });

  it.each([
    { name: "super admin", role: roles.superAdmin, path: "settings/facilities", denied: false },
    { name: "owner facilities", role: roles.owner, path: "settings/facilities", denied: false },
    { name: "owner tenants", role: roles.owner, path: "settings/tenants", denied: true },
    { name: "custom account role accounts", role: roles.accountOnly, path: "settings/accounts", denied: false },
    { name: "custom account role facilities", role: roles.accountOnly, path: "settings/facilities", denied: true },
    { name: "custom role with no permissions", role: roles.empty, path: "settings", denied: true },
    { name: "missing role", role: undefined, path: "settings", denied: true },
  ])("applies direct settings URL access for $name", ({ role, path, denied }) => {
    renderHome(role, `${APP_BASE_PATH}/${path}`);
    if (denied) {
      expect(screen.getByText("権限がありません")).toBeTruthy();
    } else {
      expect(screen.queryByText("権限がありません")).toBeNull();
    }
  });
});

describe("HomePage landing screen", () => {
  it("keeps a directly named screen instead of deciding a landing screen", () => {
    renderHome(roles.superAdmin, `${APP_BASE_PATH}/facility-comparison`);

    expect(screen.getByRole("button", { name: "施設の比較" }).getAttribute("aria-current")).toBe("page");
  });

  it("keeps the URL screen after popstate", async () => {
    renderHome(roles.superAdmin);
    window.history.pushState({}, "", `${APP_BASE_PATH}/facility-comparison`);
    window.dispatchEvent(new PopStateEvent("popstate"));

    await waitFor(() => expect(screen.getByRole("button", { name: "施設の比較" }).getAttribute("aria-current")).toBe("page"));
  });

  it.each([
    { name: "season pass sales plan direct URL", path: "season-pass-sales-plan", releasedScreens: ["season-pass-sales-plan"] as ReleasableScreenKey[], navigation: "direct", role: roles.superAdmin, denied: false },
    { name: "season pass sales plan popstate", path: "season-pass-sales-plan", releasedScreens: ["season-pass-sales-plan"] as ReleasableScreenKey[], navigation: "popstate", role: roles.superAdmin, denied: false },
    { name: "area visitor forecast direct URL", path: "area-visitor-forecast", releasedScreens: ["area-visitor-forecast"] as ReleasableScreenKey[], navigation: "direct", role: roles.superAdmin, denied: false },
    { name: "area visitor forecast popstate", path: "area-visitor-forecast", releasedScreens: ["area-visitor-forecast"] as ReleasableScreenKey[], navigation: "popstate", role: roles.superAdmin, denied: false },
    { name: "released season pass sales plan without permission", path: "season-pass-sales-plan", releasedScreens: ["season-pass-sales-plan"] as ReleasableScreenKey[], navigation: "direct", role: roles.empty, denied: true },
    { name: "released area visitor forecast without permission", path: "area-visitor-forecast", releasedScreens: ["area-visitor-forecast"] as ReleasableScreenKey[], navigation: "direct", role: roles.empty, denied: true },
  ])("falls back to facility comparison when $name is unreleased or inaccessible", async ({ path, releasedScreens: userReleasedScreens, navigation, role, denied }) => {
    const releasedScreensForUser = denied ? userReleasedScreens : undefined;
    if (navigation === "direct") {
      window.history.replaceState({}, "", `${APP_BASE_PATH}/${path}`);
      render(<HomePage user={{ ...user(role), releasedScreens: releasedScreensForUser }} onLoggedOut={() => undefined} />);
    } else {
      render(<HomePage user={{ ...user(role), releasedScreens: releasedScreensForUser }} onLoggedOut={() => undefined} />);
      window.history.pushState({}, "", `${APP_BASE_PATH}/${path}`);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }

    if (denied) {
      await waitFor(() => expect(screen.getByText("権限がありません")).toBeTruthy());
      return;
    }

    await waitFor(() => expect(screen.getByRole("button", { name: "施設の比較" }).getAttribute("aria-current")).toBe("page"));
    expect(screen.queryByText("権限がありません")).toBeNull();
    expect(screen.queryByRole("heading", { name: /^シーズン券・前売り券の販売計画$/ })).toBeNull();
    expect(screen.queryByRole("heading", { name: /^白馬エリアの来場者数予測$/ })).toBeNull();
  });

  it.each([
    { name: "release is off", role: roles.superAdmin, releasedScreens: undefined },
    { name: "role has no permission", role: { ...roles.empty, permissions: [{ area: "facility-comparison" as const, operation: "read" as const }] }, releasedScreens },
  ])("does not request sales registration status when $name", ({ role, releasedScreens: userReleasedScreens }) => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/api/facilities")) return Promise.resolve(new Response(JSON.stringify({ facilities: [] })));
      return Promise.resolve(new Response(JSON.stringify({ registered: false })));
    });

    render(<HomePage user={{ ...user(role), releasedScreens: userReleasedScreens }} onLoggedOut={() => undefined} />);

    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/sales-registration-status"))).toBe(false);
  });

  it("shows loading without a current menu item while the landing status is pending", async () => {
    const fetchMock = vi.mocked(fetch);
    let resolveStatus!: (response: Response) => void;
    const statusResponse = new Promise<Response>((resolve) => { resolveStatus = resolve; });
    fetchMock.mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/api/facilities")) return Promise.resolve(new Response(JSON.stringify({ facilities: [] })));
      if (url.includes("/api/sales-registration-status")) return statusResponse;
      return Promise.resolve(new Response(JSON.stringify({}), { status: 404 }));
    });

    render(<HomePage user={{ ...user(roles.superAdmin), releasedScreens }} onLoggedOut={() => undefined} />);
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/sales-registration-status"))).toBe(true));

    expect(screen.getByText("読み込み中")).toBeTruthy();
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
    resolveStatus(Response.json({ registered: false }));
  });

  it("shows a status read failure and lands on facility comparison", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/api/facilities")) return Promise.resolve(new Response(JSON.stringify({ facilities: [] })));
      if (url.includes("/api/sales-registration-status")) return Promise.resolve(new Response("", { status: 500 }));
      return Promise.resolve(new Response(JSON.stringify({}), { status: 404 }));
    });

    render(<HomePage user={{ ...user(roles.superAdmin), releasedScreens }} onLoggedOut={() => undefined} />);

    await waitFor(() => expect(screen.getByText("売上の登録状況を読み込めませんでした")).toBeTruthy());
    expect(screen.getByRole("button", { name: "施設の比較" }).getAttribute("aria-current")).toBe("page");
  });

  it("does not remain on loading when the facility list fails", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/api/facilities")) return Promise.reject(new Error("network"));
      if (url.includes("/api/sales-registration-status")) return Promise.resolve(Response.json({ registered: true }));
      return Promise.resolve(new Response(JSON.stringify({}), { status: 404 }));
    });

    render(<HomePage user={{ ...user(roles.superAdmin), releasedScreens }} onLoggedOut={() => undefined} />);

    await waitFor(() => {
      expect(screen.queryByText("読み込み中")).toBeNull();
      expect(screen.getByRole("button", { name: "施設の比較" }).getAttribute("aria-current")).toBe("page");
    });
  });

  it("requests status once for many facilities", async () => {
    const facilities = Array.from({ length: 120 }, (_, index) => ({ id: `facility-${index}`, name: `施設-${index}`, facilityType: "ski_resort", jmaAreaCode: "000000", createdAtIso: "2026-12-01T00:00:00.000Z" }));
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/api/facilities")) return Promise.resolve(Response.json({ facilities }));
      if (url.includes("/api/sales-registration-status")) return Promise.resolve(Response.json({ registered: true }));
      return Promise.resolve(new Response(JSON.stringify({}), { status: 404 }));
    });

    render(<HomePage user={{ ...user(roles.superAdmin), releasedScreens }} onLoggedOut={() => undefined} />);

    await waitFor(() => expect(fetchMock.mock.calls.filter(([url]) => String(url).includes("/api/sales-registration-status"))).toHaveLength(1));
  });

  it.each([
    { name: "released", userReleasedScreens: ["season-pass-sales-plan", "area-visitor-forecast"] as ReleasableScreenKey[], visible: true },
    { name: "not released", userReleasedScreens: [] as ReleasableScreenKey[], visible: false },
  ])("passes the $name screen release set through home to role management", async ({ userReleasedScreens, visible }) => {
    window.history.replaceState({}, "", `${APP_BASE_PATH}/settings/roles`);
    render(<HomePage user={{ ...user(roles.superAdmin), releasedScreens: userReleasedScreens }} onLoggedOut={() => undefined} />);
    await waitFor(() => expect(screen.getByRole("heading", { name: "ロールを追加" })).toBeTruthy());
    if (visible) {
      await waitFor(() => expect(screen.queryAllByText("シーズン券・前売り券の販売計画（閲覧）")).toHaveLength(2));
      await waitFor(() => expect(screen.queryAllByText("来場者数予測（編集）")).toHaveLength(2));
    } else {
      expect(screen.queryAllByText("シーズン券・前売り券の販売計画（閲覧）")).toHaveLength(0);
      expect(screen.queryAllByText("来場者数予測（編集）")).toHaveLength(0);
    }
  });
});
