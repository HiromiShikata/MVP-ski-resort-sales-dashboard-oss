export function checkIssuerUrl(issuer: string): { kind: "valid" } | { kind: "invalid" } {
  try {
    return new URL(issuer).protocol === "https:"
      ? { kind: "valid" }
      : { kind: "invalid" };
  } catch {
    return { kind: "invalid" };
  }
}
