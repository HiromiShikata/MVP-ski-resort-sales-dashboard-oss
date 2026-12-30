import type { WebFacility } from "../../domain/facility";

export function buildFacilityRegistrationExamples(facility: WebFacility | undefined, typeLabel: string | undefined, areaLabel: string | undefined): readonly string[] {
  const values = [["施設名", facility?.name], ["施設種別", typeLabel], ["予報区", areaLabel]]
    .filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== "");
  return values.length < 3 ? [] : values.map(([label, value]) => `「${label}」の「${value}」について教えて`);
}
