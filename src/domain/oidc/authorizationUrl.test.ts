import { describe, expect, it } from "vitest";
import { OIDC_SCOPE, buildAuthorizationUrl } from "./authorizationUrl";

describe("OIDC authorization URL", () => {
  it("builds all authorization query parameters with URL encoding", () => {
    const result = new URL(buildAuthorizationUrl({ authorizationEndpoint: "https://idp.example/authorize", clientId: "client id", redirectUri: "https://app.example/callback?a=1", state: "state+", nonce: "nonce", codeChallenge: "challenge" }));
    expect(OIDC_SCOPE).toBe("openid email profile"); expect(result.origin + result.pathname).toBe("https://idp.example/authorize");
    expect(Object.fromEntries(result.searchParams)).toEqual({ response_type: "code", client_id: "client id", redirect_uri: "https://app.example/callback?a=1", scope: OIDC_SCOPE, state: "state+", nonce: "nonce", code_challenge: "challenge", code_challenge_method: "S256" });
  });
});
