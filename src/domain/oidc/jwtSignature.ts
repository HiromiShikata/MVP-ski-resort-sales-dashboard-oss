type VerifyJwtSignatureResult =
  | { kind: "valid"; payload: Record<string, unknown> }
  | { kind: "invalid" };

function decodeBase64Url(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(value)) {
    throw new Error("invalid base64url");
  }
  const normalized = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(normalized);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export async function verifyJwtSignature(input: {
  token: string;
  jwks: { keys: JsonWebKey[] };
}): Promise<VerifyJwtSignatureResult> {
  try {
    const parts = input.token.split(".");
    if (parts.length !== 3) {
      return { kind: "invalid" };
    }
    const header = JSON.parse(
      new TextDecoder().decode(decodeBase64Url(parts[0])),
    ) as { alg?: unknown; kid?: unknown };
    const payload = JSON.parse(
      new TextDecoder().decode(decodeBase64Url(parts[1])),
    ) as unknown;
    if (
      (header.alg !== "RS256" && header.alg !== "ES256") ||
      payload === null ||
      typeof payload !== "object" ||
      Array.isArray(payload)
    ) {
      return { kind: "invalid" };
    }
    const candidates = input.jwks.keys.filter((key) => {
      const metadata = key as JsonWebKey & Record<string, unknown>;
      return (
        (header.kid === undefined || metadata.kid === header.kid) &&
        metadata.kty === (header.alg === "RS256" ? "RSA" : "EC") &&
        (metadata.alg === undefined || metadata.alg === header.alg)
      );
    });
    if (candidates.length === 0) {
      return { kind: "invalid" };
    }
    const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const signature = decodeBase64Url(parts[2]);
    for (const jwk of candidates) {
      try {
        const algorithm =
          header.alg === "RS256"
            ? { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }
            : { name: "ECDSA", namedCurve: "P-256" };
        const key = await crypto.subtle.importKey(
          "jwk",
          jwk,
          algorithm,
          false,
          ["verify"],
        );
        const verified = await crypto.subtle.verify(
          header.alg === "RS256"
            ? { name: "RSASSA-PKCS1-v1_5" }
            : { name: "ECDSA", hash: "SHA-256" },
          key,
          signature,
          data,
        );
        if (verified) {
          return { kind: "valid", payload: payload as Record<string, unknown> };
        }
      } catch {
        continue;
      }
    }
    return { kind: "invalid" };
  } catch {
    return { kind: "invalid" };
  }
}
