import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "../../domain/auth/permission";
import type { Env } from "../index";
import { handlePostAccount } from "./handler";

const state = vi.hoisted(() => ({
  role: null as Role | null,
  facilityIds: ["facility-a"],
  accounts: [] as { loginId: string; passwordHash: string }[],
}));
vi.mock("../session/find-authenticated-user", () => ({
  findAuthenticatedUser: vi.fn(() =>
    Promise.resolve(
      state.role === null
        ? null
        : {
            id: "user-1",
            loginId: "demo",
            displayName: "デモ",
            tenantId: "tenant-1",
            tenantName: "テナント",
            role: state.role,
          },
    ),
  ),
}));
vi.mock("../../adapter/d1/D1FacilityRepository", () => ({
  D1FacilityRepository: class {
    async findExistingIds(ids: string[]) {
      return ids.filter((id) => state.facilityIds.includes(id));
    }
  },
}));
vi.mock("../../adapter/d1/D1AccountRepository", () => ({
  D1AccountRepository: class {
    async findByLoginId(loginId: string) {
      return state.accounts.some((account) => account.loginId === loginId)
        ? { id: "existing" }
        : null;
    }
    async insert(account: { loginId: string }, passwordHash: string) {
      state.accounts.push({ loginId: account.loginId, passwordHash });
    }
  },
}));

const database = {
  prepare: () => ({
    bind: () => ({ first: async () => ({ tenant_id: "tenant-1" }) }),
  }),
} as unknown as D1Database;
const env = { DB: database, ASSETS: {} as Fetcher } as unknown as Env;
const body = {
  tenantId: "tenant-1",
  loginId: "staff-02",
  displayName: "担当 花子",
  roleId: "role-custom",
  facilityIds: ["facility-a"],
};
const post = (value: unknown) =>
  new Request("https://example.test/api/accounts", {
    method: "POST",
    body: JSON.stringify(value),
  });
const owner: Role = {
  id: "owner",
  name: "Owner",
  kind: "owner",
  facilityScope: "all",
  permissions: [],
};
const custom: Role = {
  id: "custom",
  name: "担当",
  kind: "custom",
  facilityScope: "assigned",
  permissions: [{ area: "account-issuance", operation: "write" }],
};

describe("handlePostAccount", () => {
  beforeEach(() => {
    state.role = owner;
    state.facilityIds = ["facility-a"];
    state.accounts = [];
  });

  it("issues an account and returns the one-time password without storing it", async () => {
    const response = await handlePostAccount(post(body), env);
    const result = (await response.json()) as {
      account: Record<string, unknown>;
      initialPassword: string;
    };
    expect(response.status).toBe(201);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(result.initialPassword).toHaveLength(16);
    expect(result.account).not.toHaveProperty("passwordHash");
    expect(state.accounts[0]?.passwordHash).not.toContain(
      result.initialPassword,
    );
  });

  it("requires account issuance write permission", async () => {
    state.role = { ...custom, permissions: [] };
    expect((await handlePostAccount(post(body), env)).status).toBe(403);
    expect(state.accounts).toHaveLength(0);
  });

  it("rejects an unregistered facility and a taken login id", async () => {
    expect(
      (
        await handlePostAccount(
          post({ ...body, facilityIds: ["facility-x"] }),
          env,
        )
      ).status,
    ).toBe(400);
    state.accounts = [{ loginId: "staff-02", passwordHash: "x" }];
    expect((await handlePostAccount(post(body), env)).status).toBe(409);
  });
});
