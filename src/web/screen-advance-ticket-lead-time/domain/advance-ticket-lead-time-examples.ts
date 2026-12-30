import type { AdvanceTicketLeadTimeData } from "./advanceTicketLeadTimeData";

function question(label: string, value: string): string {
  return `「${label}」の「${value}」について教えて`;
}

export function buildAdvanceTicketLeadTimeExamples(data: AdvanceTicketLeadTimeData): readonly string[] {
  const candidates = [
    ...data.buckets.flatMap((bucket) => bucket.sharePercent === null ? [] : [question(bucket.label, `${bucket.sharePercent}%`)]),
    ...data.cumulative.flatMap((point) => [
      point.thisSeasonTickets === null ? null : question("今シーズン", String(point.thisSeasonTickets)),
      point.lastSeasonTickets === null ? null : question("昨年", String(point.lastSeasonTickets)),
    ]).filter((value): value is string => value !== null),
  ];
  return [...new Set(candidates)].slice(0, 3);
}
