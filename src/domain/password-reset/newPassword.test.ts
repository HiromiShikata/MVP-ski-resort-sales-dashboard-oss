import { describe, expect, it } from "vitest";
import { MINIMUM_PASSWORD_LENGTH, validateNewPassword } from "./newPassword";

describe("new password validation", () => {
  it.each([
    { name: "eleven ASCII characters", password: "abcdefghijk", expected: { kind: "too_short" } },
    { name: "eleven emoji code points", password: "😀😀😀😀😀😀😀😀😀😀😀", expected: { kind: "too_short" } },
    { name: "twelve code points", password: "abcdefghij😀😀", expected: { kind: "valid" } },
  ])("returns $expected.kind for $name", ({ password, expected }) => {
    expect(validateNewPassword(password)).toEqual(expected);
  });
  it("exports the twelve-character minimum", () => expect(MINIMUM_PASSWORD_LENGTH).toBe(12));
});
