import { describe, expect, it, vi } from "vitest";
import type { Role } from "../../domain/auth/permission";
import { authorizationErrorResponse, authorizeRequest } from "./authorize";

const state = vi.hoisted(() => ({ role: null as Role | null }));
vi.mock("./find-authenticated-user", () => ({
  findAuthenticatedUser: vi.fn(() => Promise.resolve(state.role === null ? null : {
    id: "user-1", loginId: "demo", displayName: "デモ", tenantId: "tenant-1", tenantName: "テナント", role: state.role,
  })),
}));

const request = new Request("https://example.test/api/sales-records");
const custom = (permissions: Role["permissions"] = [], facilityScope: Role["facilityScope"] = "assigned"): Role => ({ id: "role-1", name: "担当", kind: "custom", facilityScope, permissions });
const owner: Role = { id: "owner", name: "Owner", kind: "owner", facilityScope: "all", permissions: [] };
const superAdmin: Role = { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] };

describe("authorizeRequest", () => {
  it.each([
    { name: "no session", role: null, area: "sales-registration" as const, operation: "write" as const, kind: "unauthenticated" },
    { name: "custom without permission", role: custom(), area: "sales-registration" as const, operation: "write" as const, kind: "forbidden" },
    { name: "custom with permission", role: custom([{ area: "sales-registration", operation: "write" }]), area: "sales-registration" as const, operation: "write" as const, kind: "permitted" },
    { name: "custom without account permission", role: custom([{ area: "sales-registration", operation: "write" }]), area: "account-issuance" as const, operation: "write" as const, kind: "forbidden" },
    { name: "owner account issuance", role: owner, area: "account-issuance" as const, operation: "write" as const, kind: "permitted" },
    { name: "super admin tenant management", role: superAdmin, area: "tenant-management" as const, operation: "write" as const, kind: "permitted" },
  ])("$name gives $kind", async ({ role, area, operation, kind }) => {
    state.role = role;
    const outcome = await authorizeRequest(request, {} as D1Database, Date.now(), { area, operation });
    expect(outcome.kind).toBe(kind);
  });
});

describe("authorizationErrorResponse", () => {
  it.each([
    { outcome: { kind: "unauthenticated" as const }, status: 401, body: { error: "unauthenticated", messages: ["ログインしてください"] } },
    { outcome: { kind: "forbidden" as const }, status: 403, body: { error: "forbidden", messages: ["この操作を行う権限がありません"] } },
  ])("returns the Japanese body", async ({ outcome, status, body }) => {
    const response = authorizationErrorResponse(outcome);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(body);
  });
});
