import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

const fixedSalt = Uint8Array.from({ length: 16 }, (_, index) => index + 1);

describe("password hashing", () => {
  it("verifies the same password against its hash", async () => {
    const stored = await hashPassword("correct-horse", fixedSalt);
    expect(await verifyPassword("correct-horse", stored)).toBe(true);
  });

  it.each([
    { name: "wrong password", plain: "wrong-horse", storedOf: "correct-horse", expected: false },
    { name: "empty password", plain: "", storedOf: "correct-horse", expected: false },
    { name: "malformed hash", plain: "correct-horse", storedOf: "not-a-hash", expected: false },
  ])("rejects $name", async ({ plain, storedOf, expected }) => {
    const stored = storedOf === "not-a-hash" ? storedOf : await hashPassword(storedOf, fixedSalt);
    expect(await verifyPassword(plain, stored)).toBe(expected);
  });

  it("produces different hashes for different salts", async () => {
    const first = await hashPassword("same-password");
    const second = await hashPassword("same-password");
    expect(first).not.toBe(second);
  });
});
