import { salesCsvHeader } from "../../../domain/sales-record/parse-sales-csv";
import { createCsvSampleUrl } from "../../../shared/csv-sample-url";
import type { SalesCategory } from "../../../domain/sales-record/sales-record";

export type RegisteredRecord = {
  date: string;
  facilityId: string;
  category: SalesCategory;
  salesYen: number;
  visitorCount: number | null;
};

export type SalesRegistrationMessage = { kind: "success" | "error"; lines: string[] } | null;

export type SalesRegistrationFormValues = {
  date: string;
  category: SalesCategory;
  salesYen: string;
  visitorCount: string;
};

/** The sample CSV carries the header only: every value in it must come from registered records, never invented. */
export function sampleCsv(): string {
  return salesCsvHeader;
}

export function validateSalesRegistrationForm({ salesYen, visitorCount, date }: SalesRegistrationFormValues): string[] {
  const errors: string[] = [];
  if (!/^\d+$/.test(salesYen.replace(/,/g, ""))) errors.push("売上は0以上の整数（円）で入力してください");
  if (visitorCount !== "" && !/^\d+$/.test(visitorCount.replace(/,/g, ""))) {
    errors.push("来場者数は0以上の整数で入力するか、空欄にしてください");
  }
  if (date === "") errors.push("日付を入力してください");
  return errors;
}

export function createSalesRegistrationPayload(
  facilityId: string,
  { date, category, salesYen, visitorCount }: SalesRegistrationFormValues,
): string {
  return JSON.stringify([
    {
      date,
      facilityId,
      category,
      salesYen: Number(salesYen.replace(/,/g, "")),
      visitorCount: visitorCount === "" ? null : Number(visitorCount.replace(/,/g, "")),
    },
  ]);
}

export function createSalesRegistrationSampleCsvUrl(): string {
  return createCsvSampleUrl(sampleCsv());
}
