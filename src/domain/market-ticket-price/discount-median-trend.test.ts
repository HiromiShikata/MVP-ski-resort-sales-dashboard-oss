import { describe, expect, it } from "vitest";
import marketTicketPrice from "../../worker/public-data/market-ticket-price.json";
import {
  discountMedianTrend,
  fewDiscountListMonths,
} from "./discount-median-trend";
import type { MarketTicketPrice } from "./market-ticket-price";

const marketTicketPriceData = marketTicketPrice as unknown as MarketTicketPrice;

type MarketMonth = MarketTicketPrice["products"][keyof MarketTicketPrice["products"]]["months"][number];

const month = (
  value: string,
  median: number | null,
  discountListCount = 20,
): MarketMonth => ({
  month: value,
  listCount: discountListCount,
  listWithDiscountCount: discountListCount,
  discountMedianPercent: median,
  discountMinPercent: median,
  discountMaxPercent: median,
  listWithPerksCount: 0,
});

describe("discountMedianTrend", () => {
  it.each([
    {
      name: "no months",
      months: [],
      expected: { kind: "none" },
    },
    {
      name: "only null medians",
      months: [month("2026-03", null), month("2026-04", null)],
      expected: { kind: "none" },
    },
    {
      name: "all medians are high",
      months: [month("2026-03", 20), month("2026-04", 24)],
      expected: { kind: "other", highMonthCount: 2, lowMonthCount: 0 },
    },
    {
      name: "a run rises after its first high month",
      months: [month("2026-03", 20), month("2026-04", 25), month("2026-05", 30)],
      expected: { kind: "other", highMonthCount: 3, lowMonthCount: 0 },
    },
    {
      name: "high run falls to zero",
      months: [
        month("2026-03", 22),
        month("2026-04", null),
        month("2026-05", 20),
        month("2026-06", 12.5),
        month("2026-07", 0),
        month("2026-08", 25),
      ],
      expected: {
        kind: "fall",
        highUntil: "2026-05",
        falling: [
          { month: "2026-06", medianPercent: 12.5 },
          { month: "2026-07", medianPercent: 0 },
        ],
      },
    },
  ])("returns the expected trend for $name", ({ months, expected }) => {
    expect(discountMedianTrend(months)).toEqual(expected);
  });

  it.each([
    {
      name: "season pass public data",
      months: marketTicketPriceData.products.season_pass.months,
      expected: {
        kind: "fall",
        highUntil: "2026-09",
        falling: [
          { month: "2026-10", medianPercent: 18.2 },
          { month: "2026-11", medianPercent: 15.8 },
          { month: "2026-12", medianPercent: 9.1 },
          { month: "2027-01", medianPercent: 0 },
        ],
      },
    },
    {
      name: "advance ticket public data",
      months: marketTicketPriceData.products.advance_ticket.months,
      expected: { kind: "other", highMonthCount: 3, lowMonthCount: 5 },
    },
  ])("matches the expected public-data trend for $name", ({ months, expected }) => {
    expect(discountMedianTrend(months)).toEqual(expected);
  });
});

describe("fewDiscountListMonths", () => {
  it.each([
    {
      name: "season pass public data",
      months: marketTicketPriceData.products.season_pass.months,
      expected: [
        { month: "2026-03", discountListCount: 5 },
        { month: "2026-04", discountListCount: 5 },
        { month: "2026-05", discountListCount: 5 },
        { month: "2026-06", discountListCount: 5 },
        { month: "2026-07", discountListCount: 9 },
        { month: "2027-02", discountListCount: 9 },
        { month: "2027-03", discountListCount: 2 },
      ],
    },
    {
      name: "advance ticket public data",
      months: marketTicketPriceData.products.advance_ticket.months,
      expected: [
        { month: "2027-01", discountListCount: 1 },
        { month: "2027-02", discountListCount: 1 },
        { month: "2027-03", discountListCount: 1 },
      ],
    },
  ])("returns only the few non-null discount lists for $name", ({ months, expected }) => {
    expect(fewDiscountListMonths(months)).toEqual(expected);
  });

  it("excludes zero-count lists and null medians", () => {
    expect(
      fewDiscountListMonths([
        month("2026-03", null, 1),
        month("2026-04", 12, 0),
        month("2026-05", 12, 9),
        month("2026-06", 12, 10),
      ]),
    ).toEqual([{ month: "2026-05", discountListCount: 9 }]);
  });
});
