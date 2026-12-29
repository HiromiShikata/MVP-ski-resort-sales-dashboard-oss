import { describe, expect, it } from "vitest";
import { RECOVERY_CODE_COUNT, issueRecoveryCodes, verifyRecoveryCode } from "./recoveryCode";
import { hashToken } from "../token/secureToken";

describe("recovery codes", () => {
  it("issues ten 16-character codes and matching hashes in order", async () => {
    const result = await issueRecoveryCodes();
    expect(RECOVERY_CODE_COUNT).toBe(10); expect(result.plainCodes).toHaveLength(10); expect(result.codeHashes).toHaveLength(10);
    expect(result.plainCodes.every(code => /^[A-Z2-7]{16}$/.test(code))).toBe(true);
    expect(result.codeHashes).toEqual(await Promise.all(result.plainCodes.map(code => hashToken(code))));
  });
  it.each([
    { name: "unused matching code", code: " abcd ", stored: [{ codeHash: "" , usedAt: null }], expected: "invalid" },
    { name: "used matching code", code: "ABCD", stored: [{ codeHash: "", usedAt: "2026-01-01T00:00:00.000Z" }], expected: "invalid" },
  ])("rejects $name", async ({ code, stored, expected }) => {
    expect(await verifyRecoveryCode({ code, stored })).toMatchObject({ kind: expected });
  });
  it("accepts a trimmed case-insensitive unused code", async () => {
    const codeHash = await hashToken("ABCD");
    expect(await verifyRecoveryCode({ code: " abcd ", stored: [{ codeHash, usedAt: null }] })).toEqual({ kind: "valid", codeHash });
  });
});
