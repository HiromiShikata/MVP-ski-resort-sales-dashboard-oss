import type { FacilityRepository } from "../facility/facility";
import { isValidSalesDate } from "../sales-record/sales-record";

export const adSiteAccessChannels = ["google", "yahoo", "meta", "line", "flyer", "organic"] as const;
export type AdSiteAccessChannel = (typeof adSiteAccessChannels)[number];

export type AdSiteAccessInput = {
  facilityId: string;
  recordDate: string;
  channel?: AdSiteAccessChannel;
  adCostYen: number | null;
  impressionCount: number | null;
  clickCount: number | null;
  siteSessionCount: number;
  advancePurchaseCount?: number | null;
};

export type AdSiteAccessRecord = AdSiteAccessInput & { id: string; createdAtIso: string; updatedAtIso: string };

export type AdSiteAccessValidation = { kind: "valid"; input: AdSiteAccessInput } | { kind: "invalid"; errors: string[] };

const paidCountFields = [
  { key: "adCostYen", label: "広告費は0以上の整数（円）で入力してください" },
  { key: "impressionCount", label: "表示回数は0以上の整数で入力してください" },
  { key: "clickCount", label: "クリック数は0以上の整数で入力してください" },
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
  const channel = adSiteAccessChannels.includes(fields.channel as AdSiteAccessChannel) ? fields.channel as AdSiteAccessChannel : null;
  if (channel === null) errors.push("経路を正しく指定してください");
  const counts: Record<string, number | null> = {};
  let organicMetricsError = false;
  for (const field of paidCountFields) {
    const current = fields[field.key];
    if (channel === "organic" && current === null) {
      counts[field.key] = null;
    } else if (channel !== "organic" && typeof current === "number" && Number.isInteger(current) && current >= 0) {
      counts[field.key] = current;
    } else if (channel === "organic") {
      organicMetricsError = true;
    } else {
      errors.push(field.label);
    }
  }
  if (organicMetricsError) errors.push("広告以外の経路では広告費、表示回数、クリック数を指定できません");
  const siteSessionCount = fields.siteSessionCount;
  if (typeof siteSessionCount !== "number" || !Number.isInteger(siteSessionCount) || siteSessionCount < 0) errors.push("サイトのアクセス数は0以上の整数で入力してください");
  const rawAdvancePurchaseCount = fields.advancePurchaseCount ?? null;
  let advancePurchaseCount: number | null = null;
  if (rawAdvancePurchaseCount !== null) {
    if (channel === "organic") errors.push("広告以外の経路では前売り購入の件数を指定できません");
    else if (typeof rawAdvancePurchaseCount === "number" && Number.isInteger(rawAdvancePurchaseCount) && rawAdvancePurchaseCount >= 0) advancePurchaseCount = rawAdvancePurchaseCount;
    else errors.push("前売り購入の件数は0以上の整数で入力してください");
  }
  if (facilityId === null || recordDate === null || errors.length > 0) return { kind: "invalid", errors };
  return {
    kind: "valid",
    input: {
      facilityId,
      recordDate,
      channel: channel as AdSiteAccessChannel,
      adCostYen: counts.adCostYen ?? null,
      impressionCount: counts.impressionCount ?? null,
      clickCount: counts.clickCount ?? null,
      siteSessionCount: siteSessionCount as number,
      advancePurchaseCount,
    },
  };
}

export interface AdSiteAccessRecordRepository {
  /** Stores the record, replacing the one already held for the same facility and date. */
  upsert(record: AdSiteAccessRecord): Promise<unknown>;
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
