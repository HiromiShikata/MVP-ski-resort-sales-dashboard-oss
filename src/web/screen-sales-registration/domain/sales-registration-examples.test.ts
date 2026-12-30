import { describe, expect, it } from "vitest";
import { buildSalesRegistrationExamples } from "./sales-registration-examples";

describe("buildSalesRegistrationExamples", () => {
  it("uses the newest date and the displayed category label", () => {
    expect(buildSalesRegistrationExamples({ date: "2026-12-30", category: "lift_ticket", salesYen: 1234, visitorCount: 56 } as never)).toEqual([
      "いちばん新しい登録の日付はいつですか", "2026-12-30のリフト券の売上はいくらですか", "2026-12-30のリフト券の来場者数は何人ですか",
    ]);
  });

  it("keeps the all-three-or-none rule when visitors are absent", () => {
    expect(buildSalesRegistrationExamples(undefined)).toEqual([]);
    expect(buildSalesRegistrationExamples({ date: "2026-12-30", category: "lift_ticket", salesYen: 1234, visitorCount: null } as never)).toEqual([]);
  });
});
