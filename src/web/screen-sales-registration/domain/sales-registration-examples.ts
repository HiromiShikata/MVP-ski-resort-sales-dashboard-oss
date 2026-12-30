import type { RegisteredRecord } from "./sales-registration";
import { salesCategoryLabels } from "../../../domain/sales-record/sales-record";

export function buildSalesRegistrationExamples(record: RegisteredRecord | undefined): readonly string[] {
  if (record === undefined) return [];
  if (record.date === "" || record.date === "—" || record.visitorCount === null) return [];
  const categoryLabel = salesCategoryLabels[record.category];
  return [
    "いちばん新しい登録の日付はいつですか",
    `${record.date}の${categoryLabel}の売上はいくらですか`,
    `${record.date}の${categoryLabel}の来場者数は何人ですか`,
  ];
}
