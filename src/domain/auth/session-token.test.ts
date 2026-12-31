import { describe, expect, it } from "vitest";
import { createSessionToken, hashSessionToken } from "./session-token";

describe("session token", () => {
  it("creates url-safe tokens of at least 43 characters", () => {
    const token = createSessionToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(createSessionToken()).not.toBe(token);
  });

  it.each([
    { token: "abc", expectedHex: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad" },
    { token: "", expectedHex: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" },
  ])("hashes $token with SHA-256", async ({ token, expectedHex }) => {
    expect(await hashSessionToken(token)).toBe(expectedHex);
  });
});
