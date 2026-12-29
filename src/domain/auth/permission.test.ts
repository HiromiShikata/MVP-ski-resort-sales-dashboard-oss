import { describe, expect, it } from "vitest";
import {
  areas,
  canGrantRole,
  isPermitted,
  type Permission,
  type Role,
} from "./permission";

const permission = (
  area: (typeof areas)[number],
  operation: "read" | "write",
): Permission => ({ area, operation });

const superAdmin: Role = {
  id: "super_admin",
  name: "SuperAdmin",
  kind: "super_admin",
  facilityScope: "all",
  permissions: [],
};
const owner: Role = {
  id: "role-owner-tenant-operator",
  name: "Owner",
  kind: "owner",
  facilityScope: "all",
  permissions: [],
};
const custom = (
  facilityScope: "all" | "assigned",
  permissions: readonly Permission[],
): Role => ({
  id: "role-custom",
  name: "売上担当",
  kind: "custom",
  facilityScope,
  permissions,
});

describe("role permissions", () => {
  it("contains tenant management in the existing areas", () => {
    expect(areas).toContain("tenant-management");
  });

  it.each([
    {
      role: superAdmin,
      area: "tenant-management",
      operation: "read" as const,
      expected: true,
    },
    {
      role: superAdmin,
      area: "account-issuance",
      operation: "write" as const,
      expected: true,
    },
    {
      role: owner,
      area: "sales-registration",
      operation: "read" as const,
      expected: true,
    },
    {
      role: owner,
      area: "tenant-management",
      operation: "read" as const,
      expected: false,
    },
    {
      role: custom("assigned", [permission("sales-registration", "write")]),
      area: "sales-registration",
      operation: "write" as const,
      expected: true,
    },
    {
      role: custom("assigned", [permission("sales-registration", "write")]),
      area: "sales-registration",
      operation: "read" as const,
      expected: true,
    },
    {
      role: custom("assigned", [permission("sales-registration", "write")]),
      area: "tenant-management",
      operation: "write" as const,
      expected: false,
    },
  ])(
    "returns $expected for $role.kind $operation on $area",
    ({ role, area, operation, expected }) => {
      expect(isPermitted(role, area as (typeof areas)[number], operation)).toBe(
        expected,
      );
    },
  );
});

describe("canGrantRole", () => {
  it.each([
    {
      name: "super admin grants owner",
      issuer: superAdmin,
      target: {
        kind: "owner" as const,
        facilityScope: "all" as const,
        permissions: [],
      },
      expected: true,
    },
    {
      name: "super admin grants custom",
      issuer: superAdmin,
      target: {
        kind: "custom" as const,
        facilityScope: "assigned" as const,
        permissions: [],
      },
      expected: true,
    },
    {
      name: "owner grants owner",
      issuer: owner,
      target: {
        kind: "owner" as const,
        facilityScope: "all" as const,
        permissions: [],
      },
      expected: true,
    },
    {
      name: "owner grants custom",
      issuer: owner,
      target: {
        kind: "custom" as const,
        facilityScope: "all" as const,
        permissions: [],
      },
      expected: true,
    },
    {
      name: "custom cannot grant owner",
      issuer: custom("all", []),
      target: {
        kind: "owner" as const,
        facilityScope: "all" as const,
        permissions: [],
      },
      expected: false,
    },
    {
      name: "custom cannot grant wider scope",
      issuer: custom("assigned", []),
      target: {
        kind: "custom" as const,
        facilityScope: "all" as const,
        permissions: [],
      },
      expected: false,
    },
    {
      name: "custom cannot grant an unheld permission",
      issuer: custom("assigned", []),
      target: {
        kind: "custom" as const,
        facilityScope: "assigned" as const,
        permissions: [permission("sales-registration", "read")],
      },
      expected: false,
    },
    {
      name: "custom grants held permissions",
      issuer: custom("assigned", [permission("sales-registration", "write")]),
      target: {
        kind: "custom" as const,
        facilityScope: "assigned" as const,
        permissions: [
          permission("sales-registration", "read"),
          permission("sales-registration", "write"),
        ],
      },
      expected: true,
    },
    {
      name: "nobody grants super admin",
      issuer: superAdmin,
      target: {
        kind: "super_admin" as const,
        facilityScope: "all" as const,
        permissions: [],
      },
      expected: false,
    },
  ])("$name", ({ issuer, target, expected }) => {
    expect(canGrantRole(issuer, target)).toBe(expected);
  });
});
