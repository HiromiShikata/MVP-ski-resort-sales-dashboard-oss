import { describe, expect, it } from "vitest";
import { buildFacilityRegistrationExamples } from "./facility-registration-examples";

describe("buildFacilityRegistrationExamples", () => {
  it("asks about the first facility and keeps its displayed name", () => {
    expect(buildFacilityRegistrationExamples({ name: "施設A" } as never, "施設種別A", "予報区A")).toEqual([
      "施設Aの施設種別は何ですか", "施設Aの予報区はどこですか", "登録している施設はどれですか",
    ]);
  });

  it("requires all three values", () => {
    expect(buildFacilityRegistrationExamples(undefined, "施設種別A", "予報区A")).toEqual([]);
    expect(buildFacilityRegistrationExamples({ name: "施設A" } as never, undefined, "予報区A")).toEqual([]);
  });
});
