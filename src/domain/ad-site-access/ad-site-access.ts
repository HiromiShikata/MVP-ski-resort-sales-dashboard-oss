import type { FacilityRepository } from "../facility/facility";
import { isValidSalesDate } from "../sales-record/sales-record";

export type AdSiteAccessInput = {
  facilityId: string;
  recordDate: string;
  adCostYen: number;
  impressionCount: number;
  clickCount: number;
  siteSessionCount: number;
};

export type AdSiteAccessRecord = AdSiteAccessInput & { id: string; createdAtIso: string; updatedAtIso: string };

export type AdSiteAccessValidation = { kind: "valid"; input: AdSiteAccessInput } | { kind: "invalid"; errors: string[] };

const countFields = [
  { key: "adCostYen", label: "広告費は0以上の整数（円）で入力してください" },
  { key: "impressionCount", label: "表示回数は0以上の整数で入力してください" },
  { key: "clickCount", label: "クリック数は0以上の整数で入力してください" },
  { key: "siteSessionCount", label: "サイトのアクセス数は0以上の整数で入力してください" },
] as const;

export function validateAdSiteAccessInput(value: unknown): AdSiteAccessValidation {
  if (typeof value !== "object" || value === null) {
    return { kind: "invalid", errors: ["広告とサイトアクセスの情報は項目を指定して送ってください"] };
  }
  const fields = value as Record<string, unknown>;
  const errors: string[] = [];
  const facilityId = typeof fields.facilityId === "string" && fields.facilityId !== "" ? fields.facilityId : null;
  if (facilityId === null) errors.push("施設を指定してください");
  const recordDate = typeof fields.recordDate === "string" && isValidSalesDate(fields.recordDate) ? fields.recordDate : null;
  if (recordDate === null) errors.push("日付は年月日（YYYY-MM-DD）で入力してください");
  const counts: Record<string, number> = {};
  for (const field of countFields) {
    const current = fields[field.key];
    if (typeof current === "number" && Number.isInteger(current) && current >= 0) {
      counts[field.key] = current;
    } else {
      errors.push(field.label);
    }
  }
  if (facilityId === null || recordDate === null || errors.length > 0) return { kind: "invalid", errors };
  return {
    kind: "valid",
    input: {
      facilityId,
      recordDate,
      adCostYen: counts.adCostYen,
      impressionCount: counts.impressionCount,
      clickCount: counts.clickCount,
      siteSessionCount: counts.siteSessionCount,
    },
  };
}

export interface AdSiteAccessRecordRepository {
  /** Stores the record, replacing the one already held for the same facility and date. */
  upsert(record: AdSiteAccessRecord): Promise<void>;
  findByFacilityId(facilityId: string): Promise<AdSiteAccessRecord[]>;
}

export type RegisterAdSiteAccessOutcome = { kind: "registered"; record: AdSiteAccessRecord } | { kind: "unregistered_facility" };

export async function registerAdSiteAccess(
  records: AdSiteAccessRecordRepository,
  facilities: FacilityRepository,
  input: AdSiteAccessInput,
  createId: () => string,
  nowIso: string,
): Promise<RegisterAdSiteAccessOutcome> {
  const registered = await facilities.findExistingIds([input.facilityId]);
  if (registered.length === 0) return { kind: "unregistered_facility" };
  const record: AdSiteAccessRecord = { ...input, id: createId(), createdAtIso: nowIso, updatedAtIso: nowIso };
  await records.upsert(record);
  return { kind: "registered", record };
}
