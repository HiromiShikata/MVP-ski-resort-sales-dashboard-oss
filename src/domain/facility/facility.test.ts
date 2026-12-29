import { describe, expect, it } from "vitest";
import { InMemoryFacilityRepository } from "./InMemoryFacilityRepository";
import { registerFacility, validateFacilityInput, type Facility } from "./facility";

const validBody = { name: "北の森スキー場", facilityType: "ski_resort", jmaAreaCode: "200000" };

describe("validateFacilityInput", () => {
  it.each([
    { name: "valid input is trimmed and accepted", body: { ...validBody, name: "  北の森スキー場  " }, expected: { kind: "valid", input: { ...validBody } } },
    { name: "empty name is rejected", body: { ...validBody, name: "   " }, expected: { kind: "invalid", errors: ["施設名は1〜50文字で入力してください"] } },
    { name: "retired snow park type is rejected", body: { ...validBody, facilityType: "snow_park" }, expected: { kind: "invalid", errors: ["施設の種類はスキー場・ゴルフ場・温浴施設・その他のいずれかを指定してください"] } },
    { name: "golf course type is accepted", body: { ...validBody, facilityType: "golf_course" }, expected: { kind: "valid", input: { ...validBody, facilityType: "golf_course" } } },
    { name: "unknown JMA area code is rejected", body: { ...validBody, jmaAreaCode: "999999" }, expected: { kind: "invalid", errors: ["気象庁の予報地域コードが正しくありません"] } },
    { name: "Hakuba area code is accepted", body: { ...validBody, jmaAreaCode: "hakuba" }, expected: { kind: "valid", input: { ...validBody, jmaAreaCode: "hakuba" } } },
    { name: "non-object body is rejected", body: null, expected: { kind: "invalid", errors: ["施設の情報は項目を指定して送ってください"] } },
  ])("$name", ({ body, expected }) => {
    expect(validateFacilityInput(body)).toEqual(expected);
  });
});

describe("registerFacility", () => {
  it("stores the facility with the generated id and the given time", async () => {
    const repository = new InMemoryFacilityRepository();
    const facility = await registerFacility(
      repository,
      { name: "北の森スキー場", facilityType: "ski_resort", jmaAreaCode: "200000" },
      () => "facility-1",
      "2026-12-22T00:00:00.000Z",
    );
    const expected: Facility = {
      id: "facility-1",
      name: "北の森スキー場",
      facilityType: "ski_resort",
      jmaAreaCode: "200000",
      createdAtIso: "2026-12-22T00:00:00.000Z",
    };
    expect(facility).toEqual(expected);
    expect(await repository.findById("facility-1")).toEqual(expected);
    expect(await repository.findExistingIds(["facility-1", "facility-2"])).toEqual(["facility-1"]);
  });
});
