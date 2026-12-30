import type { FacilityRepository } from "../facility/facility";

export const salesCategories = ["lift_ticket", "restaurant", "shop", "parking"] as const;

export type SalesCategory = (typeof salesCategories)[number];

export const salesCategoryLabels: Readonly<Record<SalesCategory, string>> = {
  lift_ticket: "リフト券",
  restaurant: "レストラン",
  shop: "ショップ",
  parking: "駐車場",
};

export const maxSalesRecordsPerRequest = 2000;

export type SalesRecordInput = {
  date: string;
  facilityId: string;
  category: SalesCategory;
  salesYen: number;
  visitorCount: number | null;
};

export type SalesRecord = SalesRecordInput & { id: string; createdAtIso: string };

export type SalesRecordValidation =
  | { kind: "valid"; records: SalesRecordInput[] }
  | { kind: "invalid"; errors: string[] };

export type UpsertSalesRecordsOutcome =
  | { kind: "saved" }
  | { kind: "unregistered_facility"; facilityIds: string[] };

export interface SalesRecordRepository {
  /** Stores the records. Returns unregistered_facility without storing anything when a facility is not registered. */
  upsertAll(records: SalesRecord[]): Promise<UpsertSalesRecordsOutcome>;
  findByFacilityId(facilityId: string): Promise<SalesRecord[]>;
  existsForFacilityIds(facilityIds: string[]): Promise<boolean>;
}

export function isValidSalesDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateSalesRecordInputs(
  items: unknown,
  labelOf: (index: number) => string = (index) => `${index + 1}件目`,
): SalesRecordValidation {
  if (!Array.isArray(items)) return { kind: "invalid", errors: ["売上データは配列で送ってください"] };
  if (items.length === 0) return { kind: "invalid", errors: ["登録する売上データがありません"] };
  if (items.length > maxSalesRecordsPerRequest) {
    return { kind: "invalid", errors: [`一度に登録できるのは${maxSalesRecordsPerRequest}件までです`] };
  }
  const errors: string[] = [];
  const records: SalesRecordInput[] = [];
  items.forEach((item, index) => {
    const label = labelOf(index);
    if (typeof item !== "object" || item === null) {
      errors.push(`${label}: 形式が正しくありません`);
      return;
    }
    const fields = item as Record<string, unknown>;
    const itemErrors: string[] = [];
    const { date, facilityId, category, salesYen, visitorCount } = fields;
    if (typeof date !== "string" || !isValidSalesDate(date)) {
      itemErrors.push(`${label}: 日付は YYYY-MM-DD 形式の実在する日付で入力してください`);
    }
    if (typeof facilityId !== "string" || facilityId.trim() === "") {
      itemErrors.push(`${label}: 施設を指定してください`);
    }
    if (typeof category !== "string" || !(salesCategories as readonly string[]).includes(category)) {
      itemErrors.push(`${label}: 区分はリフト券・レストラン・ショップ・駐車場のいずれかを指定してください`);
    }
    if (!isNonNegativeInteger(salesYen)) {
      itemErrors.push(`${label}: 売上は0以上の整数（円）で入力してください`);
    }
    if (visitorCount !== null && visitorCount !== undefined && !isNonNegativeInteger(visitorCount)) {
      itemErrors.push(`${label}: 来場者数は0以上の整数で入力するか、空欄にしてください`);
    }
    if (itemErrors.length > 0) {
      errors.push(...itemErrors);
      return;
    }
    records.push({
      date: date as string,
      facilityId: facilityId as string,
      category: category as SalesCategory,
      salesYen: salesYen as number,
      visitorCount: (visitorCount as number | null) ?? null,
    });
  });
  const duplicateErrors = findDuplicateErrors(records);
  if (errors.length > 0 || duplicateErrors.length > 0) return { kind: "invalid", errors: [...errors, ...duplicateErrors] };
  return { kind: "valid", records };
}

export type RegisterSalesRecordsOutcome =
  | { kind: "registered"; records: SalesRecord[] }
  | { kind: "unregistered_facility"; facilityIds: string[] };

/** Stores sales rows only when every facility they reference is a registered facility. */
export async function registerSalesRecords(
  repository: SalesRecordRepository,
  facilityRepository: FacilityRepository,
  inputs: SalesRecordInput[],
  createId: () => string,
  nowIso: string,
): Promise<RegisterSalesRecordsOutcome> {
  const referencedFacilityIds = [...new Set(inputs.map((input) => input.facilityId))];
  const registeredFacilityIds = await facilityRepository.findExistingIds(referencedFacilityIds);
  const unregisteredFacilityIds = referencedFacilityIds.filter((facilityId) => !registeredFacilityIds.includes(facilityId));
  if (unregisteredFacilityIds.length > 0) return { kind: "unregistered_facility", facilityIds: unregisteredFacilityIds };
  const records = inputs.map((input) => ({ ...input, id: createId(), createdAtIso: nowIso }));
  const outcome = await repository.upsertAll(records);
  if (outcome.kind === "unregistered_facility") return outcome;
  return { kind: "registered", records };
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function findDuplicateErrors(records: SalesRecordInput[]): string[] {
  const seen = new Set<string>();
  const errors: string[] = [];
  for (const record of records) {
    const key = `${record.facilityId}|${record.date}|${record.category}`;
    if (seen.has(key)) {
      errors.push(`${record.date} の${salesCategoryLabels[record.category]}が重複しています`);
    }
    seen.add(key);
  }
  return errors;
}
