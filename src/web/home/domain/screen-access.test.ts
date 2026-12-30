import { describe, expect, it } from "vitest";
import type { Role } from "../../../domain/auth/permission";
import type { ReleasableScreenKey } from "../../../domain/screen-release/screen-release";
import { canReadScreen } from "./screen-access";
import type { ScreenKey } from "./screens";

const superAdminRole: Role = {
  id: "super-admin",
  name: "Super Admin",
  kind: "super_admin",
  facilityScope: "all",
  permissions: [],
};

const ownerRole: Role = {
  id: "owner",
  name: "Owner",
  kind: "owner",
  facilityScope: "all",
  permissions: [],
};

const customSeasonPassRole: Role = {
  id: "custom-season-pass",
  name: "Season Pass Reader",
  kind: "custom",
  facilityScope: "all",
  permissions: [{ area: "season-pass-sales-plan", operation: "read" }],
};

const customNoPermissionRole: Role = {
  id: "custom-none",
  name: "No Permission",
  kind: "custom",
  facilityScope: "all",
  permissions: [],
};

const releasedBoth: readonly ReleasableScreenKey[] = [
  "season-pass-sales-plan",
  "area-visitor-forecast",
];

describe("screen access", () => {
  it.each([
    { description: "undefined role", role: undefined, releasedScreens: releasedBoth, key: "facility-comparison", expected: false },
    { description: "season pass not released", role: superAdminRole, releasedScreens: undefined, key: "season-pass-sales-plan", expected: false },
    { description: "area forecast not released", role: superAdminRole, releasedScreens: ["season-pass-sales-plan"], key: "area-visitor-forecast", expected: false },
    { description: "super admin reads released season pass", role: superAdminRole, releasedScreens: releasedBoth, key: "season-pass-sales-plan", expected: true },
    { description: "super admin reads released area forecast", role: superAdminRole, releasedScreens: releasedBoth, key: "area-visitor-forecast", expected: true },
    { description: "owner reads released season pass", role: ownerRole, releasedScreens: releasedBoth, key: "season-pass-sales-plan", expected: true },
    { description: "owner reads released area forecast", role: ownerRole, releasedScreens: releasedBoth, key: "area-visitor-forecast", expected: true },
    { description: "custom reader reads permitted season pass", role: customSeasonPassRole, releasedScreens: releasedBoth, key: "season-pass-sales-plan", expected: true },
    { description: "custom reader cannot read unpermitted area forecast", role: customSeasonPassRole, releasedScreens: releasedBoth, key: "area-visitor-forecast", expected: false },
    { description: "custom role without permissions cannot read released screen", role: customNoPermissionRole, releasedScreens: releasedBoth, key: "season-pass-sales-plan", expected: false },
    { description: "custom role without permissions cannot read facility comparison", role: customNoPermissionRole, releasedScreens: releasedBoth, key: "facility-comparison", expected: false },
    { description: "super admin reads facility comparison", role: superAdminRole, releasedScreens: releasedBoth, key: "facility-comparison", expected: true },
    { description: "owner reads settings", role: ownerRole, releasedScreens: releasedBoth, key: "settings", expected: true },
    { description: "custom role without permissions cannot read settings", role: customNoPermissionRole, releasedScreens: releasedBoth, key: "settings", expected: false },
  ] as const)("$description", ({ role, releasedScreens, key, expected }) => {
    expect(canReadScreen({
      role,
      releasedScreens,
      key: key as ScreenKey,
    })).toBe(expected);
  });
});
