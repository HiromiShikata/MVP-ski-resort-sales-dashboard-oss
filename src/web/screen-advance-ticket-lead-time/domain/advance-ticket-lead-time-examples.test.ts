import { describe, expect, it } from "vitest";
import { buildAdvanceTicketLeadTimeExamples } from "./advance-ticket-lead-time-examples";

describe("buildAdvanceTicketLeadTimeExamples", () => {
  it("uses the first visible share and latest cumulative points", () => {
    expect(buildAdvanceTicketLeadTimeExamples({
      buckets: [{ label: "3〜7日前", sharePercent: 42 }],
      cumulative: [{ label: "12月30日", thisSeasonTickets: 12, lastSeasonTickets: 9 }],
    } as never)).toEqual([
      "前売り券がいちばん多く買われているのは利用日の何日前ですか",
      "今シーズンの前売り券の累計は何枚ですか",
      "昨年の前売り券の累計は何枚でしたか",
    ]);
  });

  it("does not offer questions for null values", () => {
    expect(buildAdvanceTicketLeadTimeExamples({ buckets: [{ label: "3〜7日前", sharePercent: null }], cumulative: [{ label: "12月30日", thisSeasonTickets: null, lastSeasonTickets: null }] } as never)).toEqual([]);
  });

  it("offers the cumulative question only while the current season has a value", () => {
    expect(buildAdvanceTicketLeadTimeExamples({
      buckets: [{ label: "3〜7日前", sharePercent: null }],
      cumulative: [{ label: "7月1日", thisSeasonTickets: null, lastSeasonTickets: 4 }],
    } as never)).toEqual(["昨年の前売り券の累計は何枚でしたか"]);
  });
});
