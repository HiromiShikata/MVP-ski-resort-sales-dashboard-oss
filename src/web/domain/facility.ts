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

export const jmaAreaCodeOptions = ["hakuba", "200000", "150000", "070000", "016000"] as const;

export const jmaAreaCodeLabels: Readonly<Record<(typeof jmaAreaCodeOptions)[number], string>> = {
  hakuba: "白馬エリア（長野県）",
  "200000": "長野県",
  "150000": "新潟県",
  "070000": "福島県",
  "016000": "北海道石狩",
};

export function findFacilityName(facilities: readonly WebFacility[], facilityId: string): string {
  return facilities.find((facility) => facility.id === facilityId)?.name ?? "—";
}
