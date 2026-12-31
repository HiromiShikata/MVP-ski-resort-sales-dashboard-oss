import type { FacilityRepository } from "../facility/facility";
import { isValidSalesDate } from "../sales-record/sales-record";

export const advanceTicketTypes = ["full_day", "half_day", "multi_day", "season_pass"] as const;

export type AdvanceTicketType = (typeof advanceTicketTypes)[number];

export const advanceTicketTypeLabels: Readonly<Record<AdvanceTicketType, string>> = {
  full_day: "一日券",
  half_day: "半日券",
  multi_day: "複数日券",
  season_pass: "シーズン券",
};

export type AdvanceTicketRecordInput = {
  facilityId: string;
  purchaseDate: string;
  usageDate: string;
  ticketType: AdvanceTicketType;
  ticketCount: number;
  amountYen: number;
};

export type AdvanceTicketRecord = AdvanceTicketRecordInput & { id: string; createdAtIso: string };

export type AdvanceTicketValidation = { kind: "valid"; input: AdvanceTicketRecordInput } | { kind: "invalid"; errors: string[] };

export function validateAdvanceTicketInput(value: unknown): AdvanceTicketValidation {
  if (typeof value !== "object" || value === null) {
    return { kind: "invalid", errors: ["前売り券の情報は項目を指定して送ってください"] };
  }
  const fields = value as Record<string, unknown>;
  const errors: string[] = [];
  const facilityId = typeof fields.facilityId === "string" && fields.facilityId !== "" ? fields.facilityId : null;
  if (facilityId === null) errors.push("施設を指定してください");
  const purchaseDate = typeof fields.purchaseDate === "string" && isValidSalesDate(fields.purchaseDate) ? fields.purchaseDate : null;
  if (purchaseDate === null) errors.push("購入日は年月日（YYYY-MM-DD）で入力してください");
  const usageDate = typeof fields.usageDate === "string" && isValidSalesDate(fields.usageDate) ? fields.usageDate : null;
  if (usageDate === null) errors.push("利用日は年月日（YYYY-MM-DD）で入力してください");
  if (purchaseDate !== null && usageDate !== null && purchaseDate > usageDate) errors.push("購入日は利用日以前にしてください");
  const ticketType =
    typeof fields.ticketType === "string" && (advanceTicketTypes as readonly string[]).includes(fields.ticketType)
      ? (fields.ticketType as AdvanceTicketType)
      : null;
  if (ticketType === null) errors.push("券の種類は一日券・半日券・複数日券・シーズン券のいずれかを指定してください");
  const ticketCount = typeof fields.ticketCount === "number" && Number.isInteger(fields.ticketCount) && fields.ticketCount > 0 ? fields.ticketCount : null;
  if (ticketCount === null) errors.push("枚数は1以上の整数で入力してください");
  const amountYen = typeof fields.amountYen === "number" && Number.isInteger(fields.amountYen) && fields.amountYen >= 0 ? fields.amountYen : null;
  if (amountYen === null) errors.push("金額は0以上の整数（円）で入力してください");
  if (errors.length > 0 || facilityId === null || purchaseDate === null || usageDate === null || ticketType === null || ticketCount === null || amountYen === null) {
    return { kind: "invalid", errors };
  }
  return { kind: "valid", input: { facilityId, purchaseDate, usageDate, ticketType, ticketCount, amountYen } };
}

export interface AdvanceTicketRecordRepository {
  insert(record: AdvanceTicketRecord): Promise<void>;
  findByFacilityId(facilityId: string): Promise<AdvanceTicketRecord[]>;
}

export type RegisterAdvanceTicketOutcome = { kind: "registered"; record: AdvanceTicketRecord } | { kind: "unregistered_facility" };

export async function registerAdvanceTicket(
  records: AdvanceTicketRecordRepository,
  facilities: FacilityRepository,
  input: AdvanceTicketRecordInput,
  createId: () => string,
  nowIso: string,
): Promise<RegisterAdvanceTicketOutcome> {
  const registered = await facilities.findExistingIds([input.facilityId]);
  if (registered.length === 0) return { kind: "unregistered_facility" };
  const record: AdvanceTicketRecord = { ...input, id: createId(), createdAtIso: nowIso };
  await records.insert(record);
  return { kind: "registered", record };
}
