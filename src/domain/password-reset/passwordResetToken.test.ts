import { describe, expect, it } from "vitest";
import { PASSWORD_RESET_TOKEN_LIFETIME_MS, checkPasswordResetToken, issuePasswordResetToken, markPasswordResetTokenUsed } from "./passwordResetToken";

const now = new Date("2026-01-02T03:04:05.000Z");

describe("password reset tokens", () => {
  it("issues a hashed one-hour token record", async () => {
    const result = await issuePasswordResetToken({ userId: "user-1", now });
    expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(result.record).toMatchObject({ userId: "user-1", createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + PASSWORD_RESET_TOKEN_LIFETIME_MS).toISOString(), usedAt: null });
    expect(result.record.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it.each([
    { name: "existing unused token", record: { tokenHash: "h", userId: "u", createdAt: now.toISOString(), expiresAt: "2026-01-02T04:04:05.000Z", usedAt: null }, expected: { kind: "valid" } },
    { name: "missing token", record: null, expected: { kind: "token_invalid" } },
    { name: "used token", record: { tokenHash: "h", userId: "u", createdAt: now.toISOString(), expiresAt: "2026-01-02T04:04:05.000Z", usedAt: "2026-01-02T03:30:00.000Z" }, expected: { kind: "token_invalid" } },
    { name: "expired at boundary", record: { tokenHash: "h", userId: "u", createdAt: now.toISOString(), expiresAt: now.toISOString(), usedAt: null }, expected: { kind: "token_invalid" } },
  ])("checks $name", ({ record, expected }) => {
    expect(checkPasswordResetToken({ record, now })).toEqual(expected);
  });

  it("marks a token used without mutating its record", () => {
    const record = { tokenHash: "h", userId: "u", createdAt: now.toISOString(), expiresAt: "2026-01-02T04:04:05.000Z", usedAt: null };
    expect(markPasswordResetTokenUsed({ record, now })).toEqual({ ...record, usedAt: now.toISOString() });
    expect(record.usedAt).toBeNull();
  });
});
