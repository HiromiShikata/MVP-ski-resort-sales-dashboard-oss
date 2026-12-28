import { isJmaForecastAreaCode } from "../weather/facility-weather-area";

export const facilityTypes = ["ski_resort", "golf_course", "hot_spring", "other"] as const;

export type FacilityType = (typeof facilityTypes)[number];

export const facilityTypeLabels: Readonly<Record<FacilityType, string>> = {
  ski_resort: "スキー場",
  golf_course: "ゴルフ場",
  hot_spring: "温浴施設",
  other: "その他",
};

export const maxFacilityNameLength = 50;

export type Facility = {
  id: string;
  tenantId?: string;
  name: string;
  facilityType: FacilityType;
  jmaAreaCode: string;
  createdAtIso: string;
};

export type FacilityInput = { name: string; facilityType: FacilityType; jmaAreaCode: string; tenantId?: string };

export type FacilityValidation = { kind: "valid"; input: FacilityInput } | { kind: "invalid"; errors: string[] };

export interface FacilityRepository {
  insert(facility: Facility): Promise<void>;
  findById(facilityId: string): Promise<Facility | null>;
  findAll(): Promise<Facility[]>;
  /** Returns the subset of the given ids that are registered facilities. */
  findExistingIds(facilityIds: string[]): Promise<string[]>;
}

export function validateFacilityInput(value: unknown): FacilityValidation {
  if (typeof value !== "object" || value === null) {
    return { kind: "invalid", errors: ["施設の情報は項目を指定して送ってください"] };
  }
  const fields = value as Record<string, unknown>;
  const errors: string[] = [];
  const name = typeof fields.name === "string" ? fields.name.trim() : "";
  if (name === "" || [...name].length > maxFacilityNameLength) {
    errors.push(`施設名は1〜${maxFacilityNameLength}文字で入力してください`);
  }
  if (typeof fields.facilityType !== "string" || !(facilityTypes as readonly string[]).includes(fields.facilityType)) {
    errors.push("施設の種類はスキー場・ゴルフ場・温浴施設・その他のいずれかを指定してください");
  }
  if (typeof fields.jmaAreaCode !== "string" || !isJmaForecastAreaCode(fields.jmaAreaCode)) {
    errors.push("気象庁の予報地域コードが正しくありません");
  }
  if (errors.length > 0) return { kind: "invalid", errors };
  return {
    kind: "valid",
    input: { name, facilityType: fields.facilityType as FacilityType, jmaAreaCode: fields.jmaAreaCode as string },
  };
}

export async function registerFacility(
  repository: FacilityRepository,
  input: FacilityInput,
  createId: () => string,
  nowIso: string,
): Promise<Facility> {
  const facility: Facility = { ...input, id: createId(), createdAtIso: nowIso };
  await repository.insert(facility);
  return facility;
}
