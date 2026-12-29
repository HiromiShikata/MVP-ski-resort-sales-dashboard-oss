import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseMarketTicketPrice } from "./market-ticket-price";

const marketTicketPrice = JSON.parse(readFileSync("src/worker/public-data/market-ticket-price.json", "utf8")) as Record<string, unknown>;

describe("parseMarketTicketPrice", () => {
  it("parses the committed public data with the required aggregate fields", () => {
    const result = parseMarketTicketPrice(marketTicketPrice);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.season).toBe("2026-27");
      expect(result.value.products.season_pass.months[0]).toEqual(expect.objectContaining({ month: expect.stringMatching(/^\d{4}-\d{2}$/), listCount: expect.any(Number) }));
      expect(result.value.soldOut[0]).toEqual(expect.objectContaining({ limitPublished: expect.any(Boolean), daysMin: expect.any(Number), daysMax: expect.any(Number) }));
      expect("daysMedian" in result.value.soldOut[0]).toBe(false);
    }
  });

  it.each([
    ["missing season", { ...marketTicketPrice, season: undefined }],
    ["wrong products type", { ...marketTicketPrice, products: [] }],
    ["wrong checkedAt type", { ...marketTicketPrice, checkedAt: 28 }],
    ["wrong month format", { ...marketTicketPrice, products: { ...marketTicketPrice.products as object, season_pass: { ...(marketTicketPrice.products as { season_pass: object }).season_pass, months: [{ ...(marketTicketPrice.products as { season_pass: { months: object[] } }).season_pass.months[0], month: "December" }] } } }],
    ["non-finite number", { ...marketTicketPrice, products: { ...marketTicketPrice.products as object, season_pass: { ...(marketTicketPrice.products as { season_pass: object }).season_pass, listCount: Number.NaN } } }],
    ["legacy daysMedian", { ...marketTicketPrice, soldOut: [{ ...(marketTicketPrice.soldOut as object[])[0], daysMedian: 2 }, (marketTicketPrice.soldOut as object[])[1]] }],
  ])("rejects %s", (_name, value) => {
    expect(parseMarketTicketPrice(value)).toEqual(expect.objectContaining({ ok: false }));
  });
});
