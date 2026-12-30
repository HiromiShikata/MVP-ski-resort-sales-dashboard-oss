import type { AdvanceTicketRecord } from "../../../domain/advance-ticket/advance-ticket";

export function buildAdvanceTicketInputExamples(record: AdvanceTicketRecord | undefined): readonly string[] {
  if (record === undefined) return [];
  const values = [["購入日", record.purchaseDate], ["利用日", record.usageDate], ["枚数", String(record.ticketCount)]]
    .filter((entry): entry is [string, string] => entry[1] !== "" && entry[1] !== "—");
  return values.length < 3 ? [] : values.slice(0, 3).map(([label, value]) => `「${label}」の「${value}」について教えて`);
}
