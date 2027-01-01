import { describe, expect, it } from "vitest";
import { LOGIN_CHALLENGE_LIFETIME_MS, LOGIN_CHALLENGE_MAX_ATTEMPTS, checkLoginChallenge, issueLoginChallenge, recordLoginChallengeFailure } from "./loginChallenge";
const now = new Date("2026-01-02T03:04:05.000Z");

describe("login challenges", () => {
  it("issues a five-minute zero-attempt challenge", async () => {
    const result = await issueLoginChallenge({ userId: "u", now });
    expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(result.record).toMatchObject({ userId: "u", attemptCount: 0, createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + LOGIN_CHALLENGE_LIFETIME_MS).toISOString() });
  });
  it.each([
    { name: "open", record: { tokenHash: "h", userId: "u", attemptCount: 4, createdAt: now.toISOString(), expiresAt: "2026-01-02T03:09:05.000Z" }, expected: "open" },
    { name: "missing", record: null, expected: "token_invalid" },
    { name: "expired", record: { tokenHash: "h", userId: "u", attemptCount: 0, createdAt: now.toISOString(), expiresAt: now.toISOString() }, expected: "token_invalid" },
    { name: "maximum attempts", record: { tokenHash: "h", userId: "u", attemptCount: LOGIN_CHALLENGE_MAX_ATTEMPTS, createdAt: now.toISOString(), expiresAt: "2026-01-02T03:09:05.000Z" }, expected: "token_invalid" },
  ])("checks $name", ({ record, expected }) => expect(checkLoginChallenge({ record, now })).toEqual({ kind: expected }));
  it("increments failures immutably", () => { const record = { tokenHash: "h", userId: "u", attemptCount: 1, createdAt: now.toISOString(), expiresAt: "2026-01-02T03:09:05.000Z" }; expect(recordLoginChallengeFailure({ record })).toEqual({ ...record, attemptCount: 2 }); expect(record.attemptCount).toBe(1); });
});
