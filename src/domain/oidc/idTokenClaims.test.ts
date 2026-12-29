import { describe, expect, it } from "vitest";
import { checkIdTokenClaims } from "./idTokenClaims";
const now = new Date("2026-01-02T03:04:05.000Z"); const expected = { issuer: "https://idp.example", clientId: "client", nonce: "nonce", emailDomain: "example.com" };
const base = { iss: expected.issuer, aud: expected.clientId, exp: Math.floor(now.getTime() / 1000) + 60, nonce: expected.nonce, email_verified: true, email: "User@EXAMPLE.com" };

describe("OIDC ID token claims", () => {
  it.each([
    { name: "valid string audience", claims: base, result: { kind: "valid", email: "User@EXAMPLE.com" } },
    { name: "valid array audience", claims: { ...base, aud: ["other", "client"] }, result: { kind: "valid", email: "User@EXAMPLE.com" } },
    { name: "missing required claim", claims: { ...base, email: undefined }, result: { kind: "claim_missing" } },
    { name: "issuer mismatch", claims: { ...base, iss: "https://other.example" }, result: { kind: "issuer_mismatch" } },
    { name: "audience mismatch", claims: { ...base, aud: "other" }, result: { kind: "audience_mismatch" } },
    { name: "expired", claims: { ...base, exp: Math.floor(now.getTime() / 1000) }, result: { kind: "expired" } },
    { name: "nonce mismatch", claims: { ...base, nonce: "other" }, result: { kind: "nonce_mismatch" } },
    { name: "email unverified", claims: { ...base, email_verified: false }, result: { kind: "email_not_verified" } },
    { name: "email domain mismatch", claims: { ...base, email: "user@other.example" }, result: { kind: "email_domain_mismatch" } },
  ])("returns $result.kind for $name", ({ claims, result }) => expect(checkIdTokenClaims({ claims, expected, now })).toMatchObject(result));
});
