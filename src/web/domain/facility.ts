import type { Facility, FacilityType } from "../../domain/facility/facility";

export type WebFacility = Facility;
export type WebFacilityType = FacilityType;

export const facilityTypeLabels: Record<WebFacilityType, string> = {
  ski_resort: "スキー場",
  golf_course: "ゴルフ場",
  hot_spring: "温浴施設",
  other: "その他",
};

export const facilityTypeOptions: readonly { id: WebFacilityType; name: string }[] = [
  { id: "ski_resort", name: facilityTypeLabels.ski_resort },
  { id: "golf_course", name: facilityTypeLabels.golf_course },
  { id: "hot_spring", name: facilityTypeLabels.hot_spring },
  { id: "other", name: facilityTypeLabels.other },
];

export const jmaAreaCodeOptions = ["200000", "150000", "070000", "016000"] as const;

export function findFacilityName(facilities: readonly WebFacility[], facilityId: string): string {
  return facilities.find((facility) => facility.id === facilityId)?.name ?? "—";
}
