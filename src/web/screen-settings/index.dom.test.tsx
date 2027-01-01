import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Role } from "../../domain/auth/permission";
import SettingsScreen from "./index";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SettingsScreen", () => {
  it("opens facility, account, role and tenant management from its cards", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ facilities: [], accounts: [], roles: [], tenants: [] }), { headers: { "content-type": "application/json" } })),
    );
    const onOpen = vi.fn();
    const role: Role = {
      id: "role-super-admin",
      name: "管理者",
      kind: "super_admin",
      facilityScope: "all",
      permissions: [],
    };
    render(<SettingsScreen role={role} onOpen={onOpen} />);
    const openButtons = screen.getAllByRole("button", { name: "開く" });
    expect(openButtons).toHaveLength(4);
    fireEvent.click(openButtons[0]);
    fireEvent.click(openButtons[1]);
    fireEvent.click(openButtons[2]);
    fireEvent.click(openButtons[3]);
    expect(onOpen.mock.calls.map((call) => call[0])).toEqual([
      "settings/facilities",
      "settings/accounts",
      "settings/roles",
      "settings/tenants",
    ]);
  });

  it.each([
    {
      name: "super admin",
      role: {
        id: "role-super-admin",
        name: "管理者",
        kind: "super_admin",
        facilityScope: "all",
        permissions: [],
      } satisfies Role,
      cards: ["施設登録", "アカウント発行", "権限管理", "テナント"],
    },
    {
      name: "owner",
      role: {
        id: "role-owner",
        name: "所有者",
        kind: "owner",
        facilityScope: "all",
        permissions: [],
      } satisfies Role,
      cards: ["施設登録", "アカウント発行", "権限管理"],
    },
    {
      name: "custom account role",
      role: {
        id: "role-account",
        name: "アカウント担当",
        kind: "custom",
        facilityScope: "assigned",
        permissions: [{ area: "account-issuance", operation: "read" }],
      } satisfies Role,
      cards: ["アカウント発行"],
    },
    {
      name: "custom role with no permissions",
      role: {
        id: "role-empty",
        name: "担当者",
        kind: "custom",
        facilityScope: "assigned",
        permissions: [],
      } satisfies Role,
      cards: [],
    },
  ])("shows only readable settings cards for $name", ({ role, cards }) => {
    render(<SettingsScreen role={role} />);
    expect(screen.queryAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual(cards);
  });

  it("shows no settings cards when the role is missing", () => {
    render(<SettingsScreen />);
    expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
  });

  it("renders the settings cards it is given with their titles and content", () => {
    const ExtraCard = () => <p>拡張カードの本文</p>;
    render(<SettingsScreen settingsCards={[{ id: "extra", title: "拡張カード", Component: ExtraCard }]} />);
    expect(screen.getByRole("heading", { level: 3, name: "拡張カード" })).toBeDefined();
    expect(screen.getByText("拡張カードの本文")).toBeDefined();
  });
});
