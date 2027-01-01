import { describe, expect, it } from "vitest";
import { checkIssuerUrl } from "./issuer";

describe("OIDC issuer URL", () => it.each([
  { issuer: "https://idp.example", expected: "valid" }, { issuer: "http://idp.example", expected: "invalid" }, { issuer: "ftp://idp.example", expected: "invalid" }, { issuer: "not a URL", expected: "invalid" },
])("returns $expected for $issuer", ({ issuer, expected }) => expect(checkIssuerUrl(issuer)).toEqual({ kind: expected })));
