import { describe, expect, it } from "vitest";
import { verifyJwtSignature } from "./jwtSignature";

describe("JWT signatures", () => {
  it.each([
    { name: "malformed token", token: "not-a-jwt", jwks: { keys: [] } },
    { name: "none algorithm", token: ["eyJhbGciOiJub25lIn0", "e30", ""].join("."), jwks: { keys: [] } },
    { name: "bad base64 header", token: "!.e30.signature", jwks: { keys: [] } },
  ])("rejects $name", async ({ token, jwks }) => expect(await verifyJwtSignature({ token, jwks })).toEqual({ kind: "invalid" }));
});
