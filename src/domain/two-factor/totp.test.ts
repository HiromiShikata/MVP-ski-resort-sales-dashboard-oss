import { describe, expect, it } from "vitest";
import { base32Decode, base32Encode, buildOtpauthUri, createTotpSecret, generateTotp, verifyTotp, totpStepAt, TOTP_DIGITS, TOTP_STEP_SECONDS, TOTP_WINDOW_STEPS } from "./totp";

const secret = new TextEncoder().encode("12345678901234567890");

describe("TOTP", () => {
  it.each([
    [59, "287082"], [1111111109, "081804"], [1111111111, "050471"], [1234567890, "005924"], [2000000000, "279037"], [20000000000, "353130"],
  ])("generates RFC 6238 SHA-1 vector at %s", async (seconds, code) => {
    expect(await generateTotp({ secret, step: Math.floor(seconds / 30) })).toBe(code);
  });
  it("uses the UTC floor step and configured constants", () => {
    expect(totpStepAt(new Date(59000))).toBe(1);
    expect(TOTP_STEP_SECONDS).toBe(30); expect(TOTP_DIGITS).toBe(6); expect(TOTP_WINDOW_STEPS).toBe(1);
  });
  it.each([
    { name: "current step", offset: 0, last: null, kind: "valid" },
    { name: "previous step", offset: -1, last: null, kind: "valid" },
    { name: "next step", offset: 1, last: null, kind: "valid" },
    { name: "replayed step", offset: 0, last: 10, kind: "invalid" },
    { name: "wrong code", offset: 0, last: null, kind: "invalid" },
  ])("verifies $name", async ({ name, offset, last, kind }) => {
    const current = totpStepAt(new Date(300000));
    const step = current + offset;
    const code = name === "wrong code" ? "000000" : await generateTotp({ secret, step });
    expect(await verifyTotp({ secret, code, now: new Date(300000), lastUsedStep: last })).toMatchObject({ kind });
  });
  it("creates a 20-byte random secret", () => expect(createTotpSecret()).toHaveLength(20));
  it.each([{ bytes: Uint8Array.from([0, 31, 255]), text: "AB7P7" }, { bytes: new Uint8Array(), text: "" }])("round-trips base32", ({ bytes, text }) => {
    expect(base32Encode(bytes)).toBe(text); expect(base32Decode(text)).toEqual(bytes);
  });
  it.each(["A0", "A!"]) ("rejects invalid base32 %s", text => expect(base32Decode(text)).toBeNull());
  it("builds an encoded otpauth URI", () => {
    expect(buildOtpauthUri({ issuer: "Ski Resort", accountName: "a+b@example.com", secret })).toBe("otpauth://totp/Ski%20Resort:a%2Bb%40example.com?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=Ski%20Resort&algorithm=SHA1&digits=6&period=30");
  });
});
