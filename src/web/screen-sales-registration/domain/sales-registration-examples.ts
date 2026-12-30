import type { RegisteredRecord } from "./sales-registration";

export function buildSalesRegistrationExamples(record: RegisteredRecord | undefined): readonly string[] {
  if (record === undefined) return [];
  const format = new Intl.NumberFormat("ja-JP");
  const values = [
    ["日付", record.date],
    ["売上（円）", format.format(record.salesYen)],
    ["来場者数（人）", record.visitorCount === null ? null : format.format(record.visitorCount)],
  ].filter((entry): entry is [string, string] => entry[1] !== null && entry[1] !== "—" && entry[1] !== "");
  return values.length < 3 ? [] : values.slice(0, 3).map(([label, value]) => `「${label}」の「${value}」について教えて`);
}
