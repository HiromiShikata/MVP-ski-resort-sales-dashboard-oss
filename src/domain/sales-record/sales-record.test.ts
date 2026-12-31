import { describe, expect, it } from "vitest";
import { isValidSalesDate, validateSalesRecordInputs } from "./sales-record";

const valid = { date: "2026-12-01", facilityId: "facility-a", category: "lift_ticket", salesYen: 1000, visitorCount: 10 };

describe("isValidSalesDate", () => {
  it.each([
    { value: "2026-12-01", expected: true },
    { value: "2028-02-29", expected: true },
    { value: "2026-02-29", expected: false },
    { value: "2026-13-01", expected: false },
    { value: "2026/12/01", expected: false },
    { value: "", expected: false },
  ])("$value is $expected", ({ value, expected }) => {
    expect(isValidSalesDate(value)).toBe(expected);
  });
});

describe("validateSalesRecordInputs", () => {
  it.each([
    { name: "not an array", input: { records: [] }, errors: ["売上データは配列で送ってください"] },
    { name: "empty array", input: [], errors: ["登録する売上データがありません"] },
    { name: "non-object item", input: [1], errors: ["1件目: 形式が正しくありません"] },
    { name: "bad date", input: [{ ...valid, date: "2026-02-30" }], errors: ["1件目: 日付は YYYY-MM-DD 形式の実在する日付で入力してください"] },
    {
      name: "unknown category",
      input: [{ ...valid, category: "hotel" }],
      errors: ["1件目: 区分はリフト券・レストラン・ショップ・駐車場のいずれかを指定してください"],
    },
    { name: "negative sales", input: [{ ...valid, salesYen: -1 }], errors: ["1件目: 売上は0以上の整数（円）で入力してください"] },
    { name: "fractional sales", input: [{ ...valid, salesYen: 1.5 }], errors: ["1件目: 売上は0以上の整数（円）で入力してください"] },
    { name: "string sales", input: [{ ...valid, salesYen: "1000" }], errors: ["1件目: 売上は0以上の整数（円）で入力してください"] },
    {
      name: "bad visitors",
      input: [{ ...valid, visitorCount: "x" }],
      errors: ["1件目: 来場者数は0以上の整数で入力するか、空欄にしてください"],
    },
    { name: "duplicate key", input: [valid, { ...valid, salesYen: 5 }], errors: ["2026-12-01 のリフト券が重複しています"] },
  ])("rejects $name", ({ input, errors }) => {
    expect(validateSalesRecordInputs(input)).toEqual({ kind: "invalid", errors });
  });

  it("uses the given label for each row", () => {
    expect(validateSalesRecordInputs([{ ...valid, salesYen: -1 }], () => "5行目")).toEqual({
      kind: "invalid",
      errors: ["5行目: 売上は0以上の整数（円）で入力してください"],
    });
  });

  it("accepts valid items and defaults missing visitors to null", () => {
    const withoutVisitors: Partial<typeof valid> = { ...valid };
    delete withoutVisitors.visitorCount;
    expect(validateSalesRecordInputs([valid, { ...withoutVisitors, category: "shop" }])).toEqual({
      kind: "valid",
      records: [valid, { ...withoutVisitors, category: "shop", visitorCount: null }],
    });
  });
});
