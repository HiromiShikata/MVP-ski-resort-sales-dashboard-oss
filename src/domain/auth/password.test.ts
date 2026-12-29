import { describe, expect, it } from "vitest";
import { createLowIterationPasswordHash } from "../../test-support/password-hash-fixture";
import { hashPassword, verifyPassword } from "./password";

const fixedSalt = Uint8Array.from({ length: 16 }, (_, index) => index + 1);
const realStoredHash = hashPassword("correct-horse", fixedSalt);

describe("password hashing", () => {
  it("writes the production iteration count into a new hash", async () => {
    const [, iterations] = (await hashPassword("correct-horse", fixedSalt)).split("$");
    expect(Number(iterations)).toBe(100000);
  });

  it("builds a low-iteration fixture hash that verifies only its own password", async () => {
    const stored = await createLowIterationPasswordHash("fixture-password");
    const [, iterations] = stored.split("$");
    expect(Number(iterations)).toBe(1);
    expect(await verifyPassword("fixture-password", stored)).toBe(true);
    expect(await verifyPassword("other-password", stored)).toBe(false);
  });

  it("verifies the same password against its hash", async () => {
    const stored = await realStoredHash;
    expect(await verifyPassword("correct-horse", stored)).toBe(true);
  });

  it.each([
    { name: "wrong password", plain: "wrong-horse", storedOf: "correct-horse", expected: false },
    { name: "empty password", plain: "", storedOf: "correct-horse", expected: false },
    { name: "malformed hash", plain: "correct-horse", storedOf: "not-a-hash", expected: false },
  ])("rejects $name", async ({ plain, storedOf, expected }) => {
    const stored = storedOf === "not-a-hash" ? storedOf : await realStoredHash;
    expect(await verifyPassword(plain, stored)).toBe(expected);
  });

  it("produces different hashes for different salts", async () => {
    const otherSalt = Uint8Array.from({ length: 16 }, (_, index) => index + 2);
    const first = await realStoredHash;
    const second = await hashPassword("correct-horse", otherSalt);
    expect(first).not.toBe(second);
  });
});
