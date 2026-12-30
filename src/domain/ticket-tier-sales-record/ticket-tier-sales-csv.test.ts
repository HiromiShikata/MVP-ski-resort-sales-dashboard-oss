import { describe, expect, it } from "vitest";
import { parseTicketTierSalesCsv } from "./ticket-tier-sales-csv";
const ticketTierSalesLimits = { tierNameCharacters: 100, perksCharacters: 500, csvDataRows: 5000 } as const;

const header = "券の種類,シーズン,段階,販売日,価格,特典,販売枚数,販売数の上限";
const validRow = "シーズン券,2025-26,早割,2025-10-01,10000,リフト券付き,2,10";

const errors = (csv: string) => {
  const result = parseTicketTierSalesCsv(csv, "facility-a");
  expect(result.ok).toBe(false);
  if (result.ok) throw new Error("expected parse failure");
  return result.errors;
};

describe("parseTicketTierSalesCsv", () => {
  it("accepts every field exactly at its character limit", () => {
    const record = [
      "シーズン券",
      "2025-26",
      "a".repeat(ticketTierSalesLimits.tierNameCharacters),
      "2025-10-01",
      "10000",
      "あ".repeat(ticketTierSalesLimits.perksCharacters),
      "1",
      "",
    ].join(",");
    expect(parseTicketTierSalesCsv(`${header}\n${record}`, "facility-a")).toMatchObject({ ok: true });
  });

  it("reports a long field on its physical CSV line", () => {
    const record = [
      "シーズン券",
      "2025-26",
      "a".repeat(ticketTierSalesLimits.tierNameCharacters + 1),
      "2025-10-01",
      "10000",
      "",
      "1",
      "",
    ].join(",");
    expect(parseTicketTierSalesCsv(`${header}\n${record}`, "facility-a")).toEqual({
      ok: false,
      errors: [{ line: 2, reason: "段階は100文字以内で入力してください" }],
    });
  });

  it("rejects more than the CSV row limit at the first excess line only", () => {
    const csv = `${header}\n${Array.from({ length: ticketTierSalesLimits.csvDataRows + 1 }, () => validRow).join("\n")}\n`;
    expect(parseTicketTierSalesCsv(csv, "facility-a")).toEqual({
      ok: false,
      errors: [{ line: 5002, reason: "CSVのデータは5,000行までです" }],
    });
  });

  it("parses a valid file, quoted commas, ticket type mapping, and an empty limit", () => {
    const result = parseTicketTierSalesCsv(
      `${header}\nシーズン券,2025-26,早割,2025-10-01,10000,"リフト券,食事券",2,\n前売り券,2025-26,通常,2025-11-01,12000,,3,10`,
      "facility-a",
    );
    expect(result).toEqual({ ok: true, records: [
      { facilityId: "facility-a", ticketType: "season_pass", season: "2025-26", tierName: "早割", saleDate: "2025-10-01", priceYen: 10000, perks: "リフト券,食事券", ticketCount: 2, quantityLimit: null },
      { facilityId: "facility-a", ticketType: "advance_ticket", season: "2025-26", tierName: "通常", saleDate: "2025-11-01", priceYen: 12000, perks: "", ticketCount: 3, quantityLimit: 10 },
    ] });
  });

  it.each([
    ["unknown ticket type", "回数券", "2025-26", "早割", "2025-10-01", "10000", "", "1", ""],
    ["invalid season", "シーズン券", "2025-27", "早割", "2025-10-01", "10000", "", "1", ""],
    ["empty tier", "シーズン券", "2025-26", " ", "2025-10-01", "10000", "", "1", ""],
    ["invalid date", "シーズン券", "2025-26", "早割", "2025-02-30", "10000", "", "1", ""],
    ["invalid price", "シーズン券", "2025-26", "早割", "2025-10-01", "1.5", "", "1", ""],
    ["invalid ticket count", "シーズン券", "2025-26", "早割", "2025-10-01", "10000", "", "-1", ""],
    ["invalid quantity limit", "シーズン券", "2025-26", "早割", "2025-10-01", "10000", "", "1", "-1"],
  ])("reports the physical line for %s", (_name, ticketType, season, tierName, saleDate, price, perks, ticketCount, limit) => {
    expect(errors(`${header}\n${[ticketType, season, tierName, saleDate, price, perks, ticketCount, limit].join(",")}`)).toEqual(
      expect.arrayContaining([expect.objectContaining({ line: 2 })]),
    );
  });

  it.each([
    ["missing header column", "券の種類,シーズン,段階,販売日,価格,特典,販売枚数"],
    ["extra header column", `${header},余分な列`],
  ])("reports a header error on line 1 for %s", (_name, invalidHeader) => {
    expect(errors(invalidHeader)).toEqual(expect.arrayContaining([expect.objectContaining({ line: 1 })]));
  });

  it("returns every row error instead of stopping at the first one", () => {
    const resultErrors = errors(`${header}\nシーズン券,2025-26,,2025-10-01,0,,x,\n回数券,2025-27,通常,2025-02-30,1,,1,-1`);
    expect(resultErrors.map((error) => error.line)).toEqual(expect.arrayContaining([2, 3]));
    expect(resultErrors.length).toBeGreaterThanOrEqual(6);
  });

  it.each([
    ["price and perks", `${header}\n${validRow}\nシーズン券,2025-26,早割,2025-10-02,9000,別特典,1,10`, 3],
    ["quantity limit", `${header}\n${validRow}\nシーズン券,2025-26,通常,2025-10-02,9000,,1,9`, 3],
    ["duplicate key", `${header}\n${validRow}\n${validRow}`, 3],
  ])("reports consistency error on the later line for %s", (_name, csv, line) => {
    expect(errors(csv)).toEqual(expect.arrayContaining([expect.objectContaining({ line })]));
  });
});
