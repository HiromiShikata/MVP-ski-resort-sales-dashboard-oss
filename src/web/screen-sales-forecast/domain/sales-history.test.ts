import { describe, expect, it } from "vitest";
import { sumSalesByDate } from "./sales-history";

describe("sumSalesByDate", () => {
  it.each([
    { name: "empty", records: [], expected: [] },
    {
      name: "sums categories per date and sorts",
      records: [
        { date: "2026-12-02", facilityId: "facility-a", category: "lift", salesYen: 300 },
        { date: "2026-12-01", facilityId: "facility-a", category: "lift", salesYen: 100 },
        { date: "2026-12-01", facilityId: "facility-a", category: "food", salesYen: 50 },
      ],
      expected: [
        { date: "2026-12-01", salesYen: 150 },
        { date: "2026-12-02", salesYen: 300 },
      ],
    },
  ])("$name", ({ records, expected }) => {
    expect(sumSalesByDate(records)).toEqual(expected);
  });
});
