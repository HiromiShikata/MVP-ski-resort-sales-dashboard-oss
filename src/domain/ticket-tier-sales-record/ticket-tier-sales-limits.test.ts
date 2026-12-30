import { describe, expect, it } from "vitest";
import {
  ticketTierSalesBodyError,
  ticketTierSalesLengthErrors,
  ticketTierSalesLimits,
} from "./ticket-tier-sales-limits";

const record = {
  season: "2025-26",
  tierName: "早割",
  saleDate: "2025-10-01",
  perks: "リフト券付き",
};

describe("ticketTierSalesLimits", () => {
  it.each([
    ["season", "seasonCharacters", "シーズンは10文字以内で入力してください"],
    ["tierName", "tierNameCharacters", "段階は100文字以内で入力してください"],
    ["saleDate", "saleDateCharacters", "販売日は10文字以内で入力してください"],
    ["perks", "perksCharacters", "特典は500文字以内で入力してください"],
  ] as const)("accepts %s at the boundary and rejects one code point over it", (field, limitKey, message) => {
    const atLimit = { ...record, [field]: "あ".repeat(ticketTierSalesLimits[limitKey]) };
    expect(ticketTierSalesLengthErrors(atLimit)).toEqual([]);
    expect(ticketTierSalesLengthErrors({ ...atLimit, [field]: `${atLimit[field]}あ` })).toEqual([message]);
  });

  it("counts Unicode code points rather than UTF-16 code units", () => {
    const atLimit = { ...record, perks: "😀".repeat(ticketTierSalesLimits.perksCharacters) };
    expect(ticketTierSalesLengthErrors(atLimit)).toEqual([]);
    expect(ticketTierSalesLengthErrors({ ...atLimit, perks: `${atLimit.perks}😀` })).toEqual(["特典は500文字以内で入力してください"]);
  });

  it("accepts a JSON body at the byte boundary and rejects one byte over it", () => {
    const exact = "a".repeat(ticketTierSalesLimits.requestBodyBytes);
    expect(ticketTierSalesBodyError(exact)).toBeNull();
    expect(ticketTierSalesBodyError(`${exact}あ`)).toBe("送信する内容が大きすぎます。2MB以内にしてください");
  });
});
