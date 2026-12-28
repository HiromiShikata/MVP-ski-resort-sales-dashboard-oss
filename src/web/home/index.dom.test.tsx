import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "../../domain/auth/permission";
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

function renderHome(role: Role | undefined, path = `${APP_BASE_PATH}/`) {
  window.history.replaceState({}, "", path);
  return render(<HomePage user={user(role)} onLoggedOut={() => undefined} />);
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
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
