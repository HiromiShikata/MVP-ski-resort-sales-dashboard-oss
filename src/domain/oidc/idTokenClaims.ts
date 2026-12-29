export type IdTokenExpectation = {
  issuer: string;
  clientId: string;
  nonce: string;
  emailDomain: string;
};

export type IdTokenClaimsResult =
  | { kind: "valid"; email: string }
  | { kind: "claim_missing" }
  | { kind: "issuer_mismatch" }
  | { kind: "audience_mismatch" }
  | { kind: "expired" }
  | { kind: "nonce_mismatch" }
  | { kind: "email_not_verified" }
  | { kind: "email_domain_mismatch" };

export function checkIdTokenClaims(input: {
  claims: Record<string, unknown>;
  expected: IdTokenExpectation;
  now: Date;
}): IdTokenClaimsResult {
  const claims = input.claims;
  if (
    typeof claims.iss !== "string" ||
    (typeof claims.aud !== "string" &&
      !(
        Array.isArray(claims.aud) &&
        claims.aud.every((value) => typeof value === "string")
      )) ||
    typeof claims.exp !== "number" ||
    typeof claims.nonce !== "string" ||
    typeof claims.email !== "string" ||
    typeof claims.email_verified !== "boolean"
  ) {
    return { kind: "claim_missing" };
  }
  if (claims.iss !== input.expected.issuer) {
    return { kind: "issuer_mismatch" };
  }
  const audiences = typeof claims.aud === "string" ? [claims.aud] : claims.aud;
  if (!audiences.includes(input.expected.clientId)) {
    return { kind: "audience_mismatch" };
  }
  if (claims.exp <= Math.floor(input.now.getTime() / 1000)) {
    return { kind: "expired" };
  }
  if (claims.nonce !== input.expected.nonce) {
    return { kind: "nonce_mismatch" };
  }
  if (claims.email_verified !== true) {
    return { kind: "email_not_verified" };
  }
  const at = claims.email.lastIndexOf("@");
  if (
    at <= 0 ||
    claims.email.slice(at + 1).toLowerCase() !== input.expected.emailDomain.toLowerCase()
  ) {
    return { kind: "email_domain_mismatch" };
  }
  return { kind: "valid", email: claims.email };
}
