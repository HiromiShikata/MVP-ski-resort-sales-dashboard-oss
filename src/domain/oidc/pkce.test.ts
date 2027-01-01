import { describe, expect, it } from "vitest";
import { createPkceChallenge, createPkceVerifier } from "./pkce";

describe("OIDC PKCE", () => {
  it("creates a 43-character base64url verifier", () => expect(createPkceVerifier()).toMatch(/^[A-Za-z0-9_-]{43}$/));
  it("matches the RFC 7636 S256 vector", async () => expect(await createPkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"));
});
