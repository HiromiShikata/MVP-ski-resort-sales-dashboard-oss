import { describe, expect, it } from "vitest";
import { generateInitialPassword, issuedCharacterSet, initialPasswordLength } from "./initial-password";

function sequence(values: number[]): (length: number) => Uint8Array {
  let next = 0;
  return (length) => Uint8Array.from({ length }, () => values[next++ % values.length]);
}

describe("generateInitialPassword", () => {
  it("maps bytes onto the alphabet and skips bytes that would bias the choice", () => {
    const limit = Math.floor(256 / issuedCharacterSet.length) * issuedCharacterSet.length;
    const biased = Array.from({ length: initialPasswordLength }, () => limit);
    const password = generateInitialPassword(sequence([...biased, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]));

    expect(password).toHaveLength(initialPasswordLength);
    expect([...password].every((character) => issuedCharacterSet.includes(character))).toBe(true);
    expect(password).toBe([...Array.from({ length: initialPasswordLength }, (_, index) => issuedCharacterSet[index])].join(""));
  });
});
