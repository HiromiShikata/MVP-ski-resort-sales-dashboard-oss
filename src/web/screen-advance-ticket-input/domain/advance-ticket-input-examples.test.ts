import { describe, expect, it } from "vitest";
import { buildAdvanceTicketInputExamples } from "./advance-ticket-input-examples";

describe("buildAdvanceTicketInputExamples", () => {
  it("asks about the newest purchase and its usage record", () => {
    expect(buildAdvanceTicketInputExamples({ purchaseDate: "2026-12-30", usageDate: "2027-01-02", ticketCount: 4 } as never)).toEqual([
      "いちばん新しい購入日はいつですか", "いちばん先の利用日はいつですか", "2026-12-30に購入した2027-01-02利用の券は何枚ですか",
    ]);
  });

  it("omits the whole set when a required value is missing", () => {
    expect(buildAdvanceTicketInputExamples(undefined)).toEqual([]);
    expect(buildAdvanceTicketInputExamples({ purchaseDate: "", usageDate: "2027-01-02", ticketCount: 4 } as never)).toEqual([]);
  });
});
