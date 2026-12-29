export type FirstSaleMonth = {
  month: string;
  listCount: number;
  maxDiscountMedianPercent?: number;
  discountListCount?: number;
};

export type MarketTicketPrice = {
  season: string;
  checkedAt: string;
  products: Record<
    "season_pass" | "advance_ticket",
    {
      listCount: number;
      datedListCount: number;
      undatedListCount: number;
      sellerCount: number;
      months: {
        month: string;
        listCount: number;
        listWithDiscountCount: number;
        discountMedianPercent: number | null;
        discountMinPercent: number | null;
        discountMaxPercent: number | null;
        listWithPerksCount: number;
      }[];
      firstSaleMonth: FirstSaleMonth[];
      priceLevelCount: unknown[];
      withLimitCount: number;
      withPerksCount: number;
    }
  >;
  soldOut: {
    limitPublished: boolean;
    announcementCount: number;
    datedCount: number;
    soldOutWithin7DaysCount: number;
    daysMin: number | null;
    daysMax: number | null;
  }[];
};

const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export function parseMarketTicketPrice(
  json: unknown,
): { ok: true; value: MarketTicketPrice } | { ok: false; reason: string } {
  if (typeof json !== "object" || json === null) {
    return { ok: false, reason: "object required" };
  }

  const root = json as Record<string, unknown>;
  const products = root.products;
  if (
    typeof root.season !== "string" ||
    typeof root.checkedAt !== "string" ||
    typeof products !== "object" ||
    products === null ||
    !Array.isArray(root.soldOut)
  ) {
    return { ok: false, reason: "invalid root" };
  }

  const parsedProducts = {} as MarketTicketPrice["products"];
  for (const key of ["season_pass", "advance_ticket"] as const) {
    const product = (products as Record<string, unknown>)[key];
    if (typeof product !== "object" || product === null) {
      return { ok: false, reason: "invalid product" };
    }

    const item = product as Record<string, unknown>;
    const aggregateFields = [
      "listCount",
      "datedListCount",
      "undatedListCount",
      "sellerCount",
      "withLimitCount",
      "withPerksCount",
    ];
    if (
      aggregateFields.some((field) => !finite(item[field])) ||
      !Array.isArray(item.months) ||
      !Array.isArray(item.firstSaleMonth) ||
      !Array.isArray(item.priceLevelCount)
    ) {
      return { ok: false, reason: "invalid product fields" };
    }

    if (
      item.months.some(
        (month) =>
          typeof month !== "object" ||
          month === null ||
          typeof (month as Record<string, unknown>).month !== "string" ||
          !/^\d{4}-\d{2}$/.test(
            (month as Record<string, unknown>).month as string,
          ),
      ) ||
      item.firstSaleMonth.some(
        (month) =>
          typeof month !== "object" ||
          month === null ||
          typeof (month as Record<string, unknown>).month !== "string" ||
          !/^\d{4}-\d{2}$/.test(
            (month as Record<string, unknown>).month as string,
          ),
      )
    ) {
      return { ok: false, reason: "invalid month" };
    }

    parsedProducts[key] = item as MarketTicketPrice["products"][typeof key];
  }

  const soldOut = root.soldOut.map((item) => {
    if (typeof item !== "object" || item === null) {
      return null;
    }
    const row = item as Record<string, unknown>;
    const required = [
      "announcementCount",
      "datedCount",
      "soldOutWithin7DaysCount",
    ];
    if (
      typeof row.limitPublished !== "boolean" ||
      required.some((field) => !finite(row[field])) ||
      (row.daysMin !== null && !finite(row.daysMin)) ||
      (row.daysMax !== null && !finite(row.daysMax)) ||
      "daysMedian" in row
    ) {
      return null;
    }
    return {
      limitPublished: row.limitPublished,
      announcementCount: row.announcementCount,
      datedCount: row.datedCount,
      soldOutWithin7DaysCount: row.soldOutWithin7DaysCount,
      daysMin: row.daysMin,
      daysMax: row.daysMax,
    };
  });

  if (soldOut.some((row) => row === null)) {
    return { ok: false, reason: "invalid sold out" };
  }
  return {
    ok: true,
    value: {
      season: root.season,
      checkedAt: root.checkedAt,
      products: parsedProducts,
      soldOut: soldOut as MarketTicketPrice["soldOut"],
    },
  };
}
