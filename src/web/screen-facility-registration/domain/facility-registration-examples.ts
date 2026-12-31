import type { WebFacility } from "../../domain/facility";

export function buildFacilityRegistrationExamples(facility: WebFacility | undefined, typeLabel: string | undefined, areaLabel: string | undefined): readonly string[] {
  if (facility === undefined || facility.name === "" || typeLabel === undefined || typeLabel === "" || areaLabel === undefined || areaLabel === "") return [];
  return [
    `${facility.name}の施設種別は何ですか`,
    `${facility.name}の予報区はどこですか`,
    "登録している施設はどれですか",
  ];
}
