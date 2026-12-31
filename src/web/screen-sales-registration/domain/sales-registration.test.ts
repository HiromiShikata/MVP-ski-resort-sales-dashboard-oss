import { describe, expect, it } from "vitest";
import { createSalesRegistrationPayload, createSalesRegistrationSampleCsvUrl, sampleCsv, validateSalesRegistrationForm } from "./sales-registration";

describe("sales registration domain helpers", () => {
  it.each([
    { name: "valid values", values: { date: "2026-12-18", category: "lift_ticket" as const, salesYen: "1,250,000", visitorCount: "820" }, expected: [] },
    { name: "invalid sales", values: { date: "2026-12-18", category: "lift_ticket" as const, salesYen: "", visitorCount: "820" }, expected: ["売上は0以上の整数（円）で入力してください"] },
    { name: "invalid visitor count and date", values: { date: "", category: "lift_ticket" as const, salesYen: "120000", visitorCount: "-1" }, expected: ["来場者数は0以上の整数で入力するか、空欄にしてください", "日付を入力してください"] },
  ])("validates $name", ({ values, expected }) => {
    expect(validateSalesRegistrationForm(values)).toEqual(expected);
  });

  it("creates the unchanged payload and BOM sample", () => {
    const values = { date: "2026-12-18", category: "shop" as const, salesYen: "128,500", visitorCount: "" };
    expect(createSalesRegistrationPayload("facility-a", values)).toBe('[{"date":"2026-12-18","facilityId":"facility-a","category":"shop","salesYen":128500,"visitorCount":null}]');
    expect(sampleCsv()).toBe("date,facility,category,sales_yen,visitors");
    expect(decodeURIComponent(createSalesRegistrationSampleCsvUrl().split(",")[1])).toBe("\uFEFFdate,facility,category,sales_yen,visitors\n");
  });
});
