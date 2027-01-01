import { describe, expect, it } from "vitest";
import { createRandomToken, hashToken } from "./secureToken";

describe("secure tokens", () => {
  it("creates a 32-byte base64url token without padding", () => {
    const token = createRandomToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it.each([
    { token: "", expected: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" },
    { token: "abc", expected: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad" },
  ])("hashes $token as lowercase SHA-256", async ({ token, expected }) => {
    expect(await hashToken(token)).toBe(expected);
  });
});
