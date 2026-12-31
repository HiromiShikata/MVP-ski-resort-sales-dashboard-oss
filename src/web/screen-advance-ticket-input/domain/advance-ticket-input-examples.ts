import type { AdvanceTicketRecord } from "../../../domain/advance-ticket/advance-ticket";

export function buildAdvanceTicketInputExamples(record: AdvanceTicketRecord | undefined): readonly string[] {
  if (record === undefined) return [];
  if (record.purchaseDate === "" || record.purchaseDate === "—" || record.usageDate === "" || record.usageDate === "—") return [];
  return [
    "いちばん新しい購入日はいつですか",
    "いちばん先の利用日はいつですか",
    `${record.purchaseDate}に購入した${record.usageDate}利用の券は何枚ですか`,
  ];
}
