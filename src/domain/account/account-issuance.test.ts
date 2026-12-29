import { describe, expect, it, vi } from "vitest";
import { InMemoryFacilityRepository } from "../facility/InMemoryFacilityRepository";

// Issuance is not about hashing cost, so the initial password is hashed with the low-iteration fixture.
// verifyPassword stays the real implementation, so the assertions still check the stored hash.
vi.mock("../auth/password", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../auth/password")>();
  const { createLowIterationPasswordHash } = await import("../../test-support/password-hash-fixture");
  return { ...actual, hashPassword: (plainPassword: string) => createLowIterationPasswordHash(plainPassword) };
});
import { verifyPassword } from "../auth/password";
import { issueAccount, validateAccountIssuanceInput, type AccountRepository, type IssuedAccount } from "./account-issuance";

const input = { tenantId: "tenant-1", loginId: "staff-01", displayName: "担当 太郎", roleId: "role-custom", facilityIds: ["facility-1"] };
const expectedIssued = "Init-Pass-123456";

describe("validateAccountIssuanceInput", () => {
  it.each([
    { name: "valid account", body: input, expected: { kind: "valid", input } },
    { name: "missing tenant", body: { ...input, tenantId: "" }, expected: { kind: "invalid", errors: ["テナントを指定してください"] } },
    { name: "missing role", body: { ...input, roleId: "" }, expected: { kind: "invalid", errors: ["ロールを指定してください"] } },
    { name: "empty facilities are accepted", body: { ...input, facilityIds: [] }, expected: { kind: "valid", input: { ...input, facilityIds: [] } } },
    { name: "short login id", body: { ...input, loginId: "ab" }, expected: { kind: "invalid", errors: ["ログイン ID は英数字・_・- の3〜32文字で入力してください"] } },
  ])("$name", ({ body, expected }) => expect(validateAccountIssuanceInput(body)).toEqual(expected));
});

describe("issueAccount", () => {
  it("issues an account with a hashed initial password and returns it once", async () => {
    const saved: { account: IssuedAccount; passwordHash: string }[] = [];
    const accounts: AccountRepository = { findByLoginId: async () => null, insert: async (account, passwordHash) => { saved.push({ account, passwordHash }); } };
    const facilities = new InMemoryFacilityRepository();
    await facilities.insert({ id: "facility-1", tenantId: "tenant-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" });
    const outcome = await issueAccount(accounts, facilities, input, { createId: () => "user-1", createInitialPassword: () => expectedIssued, nowIso: "2026-12-22T00:00:00.000Z" });
    expect(outcome).toEqual({ kind: "issued", account: { id: "user-1", ...input, createdAtIso: "2026-12-22T00:00:00.000Z" }, initialPassword: expectedIssued });
    expect(saved).toHaveLength(1);
    expect(await verifyPassword(expectedIssued, saved[0].passwordHash)).toBe(true);
  });

  it("rejects a login id already in use and an unregistered facility", async () => {
    let inserted = false;
    const accounts: AccountRepository = { findByLoginId: async (loginId) => loginId === "staff-01" ? { id: "user-0" } : null, insert: async () => { inserted = true; } };
    const dependencies = { createId: () => "user-1", createInitialPassword: () => "x", nowIso: "2026-12-22T00:00:00.000Z" };
    expect(await issueAccount(accounts, new InMemoryFacilityRepository(), input, dependencies)).toEqual({ kind: "unregistered_facility", facilityIds: ["facility-1"] });
    expect(await issueAccount(accounts, new InMemoryFacilityRepository(), { ...input, facilityIds: [] }, dependencies)).toEqual({ kind: "login_id_taken" });
    expect(inserted).toBe(false);
  });
});
