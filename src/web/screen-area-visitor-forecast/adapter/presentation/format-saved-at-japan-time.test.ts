import { describe, expect, it } from "vitest";
import { formatSavedAtJapanTime } from "./format-saved-at-japan-time";

describe("formatSavedAtJapanTime", () => {
  it.each([
    { savedAt: "2026-12-28T17:06:00Z", expected: "2026年12月29日 02:06" },
    { savedAt: "2026-12-31T15:00:00Z", expected: "2027年1月1日 00:00" },
    { savedAt: "2026-01-01T00:00:00Z", expected: "2026年1月1日 09:00" },
  ])("shows $savedAt in Japan time as $expected", ({ savedAt, expected }) => {
    expect(formatSavedAtJapanTime(savedAt)).toBe(expected);
  });
});
