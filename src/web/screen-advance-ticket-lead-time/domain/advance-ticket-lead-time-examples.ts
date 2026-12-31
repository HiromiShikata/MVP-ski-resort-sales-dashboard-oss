import type { AdvanceTicketLeadTimeData } from "./advanceTicketLeadTimeData";

export function buildAdvanceTicketLeadTimeExamples(data: AdvanceTicketLeadTimeData): readonly string[] {
  const largestShare = data.buckets.reduce(
    (largest, bucket) => bucket.sharePercent !== null && (largest === null || largest.sharePercent === null || bucket.sharePercent > largest.sharePercent) ? bucket : largest,
    null as (typeof data.buckets)[number] | null,
  );
  const hasThisSeasonCumulative = data.cumulative.some((point) => point.thisSeasonTickets !== null);
  const hasLastSeasonCumulative = data.cumulative.some((point) => point.lastSeasonTickets !== null);
  return [
    largestShare === null ? null : "前売り券がいちばん多く買われているのは利用日の何日前ですか",
    hasThisSeasonCumulative ? "今シーズンの前売り券の累計は何枚ですか" : null,
    hasLastSeasonCumulative ? "昨年の前売り券の累計は何枚でしたか" : null,
  ].filter((value): value is string => value !== null);
}
