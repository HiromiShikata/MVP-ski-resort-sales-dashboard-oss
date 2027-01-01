import { describe, expect, it } from "vitest";
import { SIGN_UP_EXPIRY_HOURS, createSignUpRequest, decideSignUpVerification, validateSignUpInput } from "./sign-up";

const validInput = { email: "owner@example.com", organizationName: "Example Operator", displayName: "Demo Owner", password: "abcdefghijkl" };
const NOW = new Date("2026-12-28T15:30:00.000Z");

describe("validateSignUpInput", () => {
  it.each([
    { name: "valid input", input: validInput, valid: true },
    { name: "12-character password", input: { ...validInput, password: "123456789012" }, valid: true },
    { name: "11-character password", input: { ...validInput, password: "12345678901" }, valid: false, errors: ["password_too_short"] },
    { name: "email without at sign", input: { ...validInput, email: "owner.example.com" }, valid: false, errors: ["invalid_email"] },
    { name: "email without domain dot", input: { ...validInput, email: "owner@example" }, valid: false, errors: ["invalid_email"] },
    { name: "email with spaces", input: { ...validInput, email: "owner @example.com" }, valid: false, errors: ["invalid_email"] },
    { name: "email over 254 characters", input: { ...validInput, email: `${"a".repeat(245)}@example.com` }, valid: false, errors: ["invalid_email"] },
    { name: "blank organization and display name", input: { ...validInput, organizationName: "  ", displayName: "\t" }, valid: false, errors: ["invalid_organization_name", "invalid_display_name"] },
    { name: "all invalid fields", input: { email: "bad", organizationName: "", displayName: "", password: "short" }, valid: false, errors: ["invalid_email", "invalid_organization_name", "invalid_display_name", "password_too_short"] },
  ])("reports $name", ({ input, valid, errors }) => {
    const result = validateSignUpInput(input);
    if (valid) expect(result).toEqual({ valid: true });
    else expect(result).toEqual({ valid: false, errors });
  });
});

describe("createSignUpRequest", () => {
  it("sets the request and its 24-hour expiry from the supplied time", () => {
    expect(SIGN_UP_EXPIRY_HOURS).toBe(24);
    expect(createSignUpRequest({ id: "request-1", ...validInput, passwordHash: "password-hash", tokenHash: "token-hash", now: NOW })).toEqual({
      id: "request-1", email: validInput.email, organizationName: validInput.organizationName, displayName: validInput.displayName,
      passwordHash: "password-hash", tokenHash: "token-hash", createdAt: NOW.toISOString(),
      expiresAt: "2026-12-29T15:30:00.000Z", verifiedAt: null,
    });
  });
});

describe("decideSignUpVerification", () => {
  const request = createSignUpRequest({ id: "request-1", ...validInput, passwordHash: "password-hash", tokenHash: "token-hash", now: NOW });
  it.each([
    { name: "missing request", request: null, now: NOW, expected: "token_invalid" },
    { name: "already verified", request: { ...request, verifiedAt: NOW.toISOString() }, now: NOW, expected: "token_invalid" },
    { name: "at expiry", request, now: new Date("2026-12-29T15:30:00.000Z"), expected: "token_invalid" },
    { name: "after expiry", request, now: new Date("2026-12-29T15:30:00.001Z"), expected: "token_invalid" },
    { name: "before expiry", request, now: new Date("2026-12-29T15:29:59.999Z"), expected: "verified" },
  ])("returns $expected for $name", ({ request, now, expected }) => {
    expect(decideSignUpVerification({ request, now })).toBe(expected);
  });
});
