import { describe, expect, it } from "vitest";
import { yoyAxisDomain } from "./FacilityComparisonView";

describe("yoyAxisDomain", () => {
  it.each([
    { name: "mixed signs keep the data extent around zero", minimum: -5, maximum: 12, expected: [-5, 12] },
    { name: "positive data keeps zero as the lower bound", minimum: 3, maximum: 12, expected: [0, 12] },
    { name: "negative data keeps zero as the upper bound", minimum: -7, maximum: -2, expected: [-7, 0] },
    { name: "all zero data gives a non-degenerate domain that still contains zero", minimum: 0, maximum: 0, expected: [0, 1] },
  ])("$name", ({ minimum, maximum, expected }) => {
    expect(yoyAxisDomain(minimum, maximum)).toEqual(expected);
  });
});
