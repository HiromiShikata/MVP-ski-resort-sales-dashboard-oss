import type { AdvanceTicketLeadTimeData } from "./advanceTicketLeadTimeData";

export function buildAdvanceTicketLeadTimeExamples(data: AdvanceTicketLeadTimeData): readonly string[] {
  const largestShare = data.buckets.reduce(
    (largest, bucket) => bucket.sharePercent !== null && (largest === null || largest.sharePercent === null || bucket.sharePercent > largest.sharePercent) ? bucket : largest,
    null as (typeof data.buckets)[number] | null,
  );
  const latestPoint = [...data.cumulative].reverse();
  const thisSeasonPoint = latestPoint.find((point) => point.thisSeasonTickets !== null);
  const lastSeasonPoint = latestPoint.find((point) => point.lastSeasonTickets !== null);
  return [
    largestShare === null ? null : "前売り券がいちばん多く買われているのは利用日の何日前ですか",
    thisSeasonPoint === undefined ? null : `今シーズンの前売り券は${thisSeasonPoint.label}の時点で何枚ですか`,
    lastSeasonPoint === undefined ? null : `昨年の前売り券は${lastSeasonPoint.label}の時点で何枚でしたか`,
  ].filter((value): value is string => value !== null);
}
