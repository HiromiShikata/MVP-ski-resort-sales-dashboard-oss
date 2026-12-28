import { describe, expect, it } from "vitest";
import { japaneseBusinessDate } from "./business-date";

describe("Japanese business dates", () => {
  it.each([
    { name: "before the day boundary", instant: "2026-12-18T14:59:59Z", expected: "2026-12-18" },
    { name: "at the day boundary", instant: "2026-12-18T15:00:00Z", expected: "2026-12-19" },
    { name: "at a month boundary", instant: "2026-01-31T15:00:00Z", expected: "2026-02-01" },
    { name: "at a year boundary", instant: "2026-12-31T15:00:00Z", expected: "2027-01-01" },
  ])("returns the Japanese date $name", ({ instant, expected }) => {
    expect(japaneseBusinessDate(new Date(instant))).toBe(expected);
  });

  it.each([
    { instant: "2026-12-18T14:59:59Z", expected: "2026-12-17" },
    { instant: "2026-12-18T15:00:00Z", expected: "2026-12-18" },
    { instant: "2026-01-01T00:00:00Z", expected: "2025-12-31" },
  ])("returns the previous Japanese date for $instant", ({ instant, expected }) => {
    expect(japaneseBusinessDate(new Date(instant), -1)).toBe(expected);
  });
});
