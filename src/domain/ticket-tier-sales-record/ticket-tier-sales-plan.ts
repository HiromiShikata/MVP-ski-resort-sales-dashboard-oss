import type { TicketTierSalesRecord } from "./ticket-tier-sales-record";
export type { TicketTierSalesRecord } from "./ticket-tier-sales-record";

export type SalesOutcome = {
  soldOutDate: string | null;
  totalCount: number;
  salesYen: number;
  remainingUnits: number | null;
  unitsPerDayByTier: Record<string, number>;
  cumulativeUnitsSold: number[];
};

type Tier = {
  name: string;
  price: number;
  start: string;
  end: string;
  total: number;
  days: number;
};
type DailySales = { dateOrdinal: number; count: number; price: number };

type ProjectionMode = "day mode" | "tier mode";

const ordinal = (value: string) =>
  Math.round(
    (Date.parse(`${value}T00:00:00Z`) - Date.parse("1970-01-01T00:00:00Z")) /
      86400000,
  );
const isoDate = (value: number) =>
  new Date(value * 86400000).toISOString().slice(0, 10);

function buildTiers(
  records: readonly TicketTierSalesRecord[],
  starts: Readonly<Record<string, string>>,
): Tier[] {
  const grouped = new Map<string, TicketTierSalesRecord[]>();
  records.forEach((record) => {
    grouped.set(record.tierName, [
      ...(grouped.get(record.tierName) ?? []),
      record,
    ]);
  });
  const result = [...grouped]
    .map(([name, rows]) => {
      const dates = rows.map((row) => row.saleDate).sort();
      return {
        name,
        price: rows[0].priceYen,
        start: starts[name] ?? dates[0],
        end: dates.at(-1) as string,
        total: rows.reduce((sum, row) => sum + row.ticketCount, 0),
        days: new Set(dates).size,
      };
    })
    .sort(
      (left, right) =>
        ordinal(left.start) - ordinal(right.start) ||
        left.name.localeCompare(right.name),
    );

  if (Object.keys(starts).length > 0)
    for (let index = 1; index < result.length; index += 1) {
      if (ordinal(result[index - 1].start) >= ordinal(result[index].start)) {
        throw new Error("段階の開始日は、前の段階より後の日にしてください");
      }
    }
  return result;
}

function unitsPerDayByTier(records: readonly TicketTierSalesRecord[]) {
  return Object.fromEntries(
    buildTiers(records, {}).map((tier) => [tier.name, tier.total / tier.days]),
  );
}

function applyCap(
  records: readonly TicketTierSalesRecord[],
  daily: readonly DailySales[],
): SalesOutcome {
  const cap = records[0]?.quantityLimit ?? null;
  let count = 0;
  let sales = 0;
  let soldOutDate: string | null = null;
  const cumulativeUnitsSold: number[] = [];

  for (const value of [...daily].sort(
    (left, right) =>
      left.dateOrdinal - right.dateOrdinal || left.price - right.price,
  )) {
    const taken =
      cap === null
        ? value.count
        : Math.min(value.count, Math.max(0, cap - count));
    count += taken;
    sales += taken * value.price;
    cumulativeUnitsSold.push(count);
    if (cap !== null && count >= cap) {
      soldOutDate = isoDate(value.dateOrdinal);
      break;
    }
  }

  const outcome = {
    soldOutDate,
    totalCount: Math.round(count),
    salesYen: Math.round(sales),
  };
  Object.defineProperties(outcome, {
    remainingUnits: {
      value: cap === null ? null : Math.max(0, cap - count),
      enumerable: false,
    },
    unitsPerDayByTier: {
      value: unitsPerDayByTier(records),
      enumerable: false,
    },
    cumulativeUnitsSold: { value: cumulativeUnitsSold, enumerable: false },
  });
  return outcome as SalesOutcome;
}

export function recordedSalesOutcome(
  records: readonly TicketTierSalesRecord[],
): SalesOutcome {
  const daily = new Map<string, DailySales>();
  records.forEach((record) => {
    const dateOrdinal = ordinal(record.saleDate);
    const key = `${dateOrdinal}|${record.priceYen}`;
    const current = daily.get(key);
    daily.set(key, {
      dateOrdinal,
      count: (current?.count ?? 0) + record.ticketCount,
      price: record.priceYen,
    });
  });
  return applyCap(
    records,
    [...daily.values()],
  );
}

function project(
  records: readonly TicketTierSalesRecord[],
  starts: Readonly<Record<string, string>>,
  mode: ProjectionMode,
): SalesOutcome {
  const tierRows = buildTiers(records, starts);
  const daily: DailySales[] = [];
  tierRows.forEach((tier, index) => {
    const begin = ordinal(tier.start);
    const end =
      index + 1 < tierRows.length
        ? ordinal(tierRows[index + 1].start) - 1
        : ordinal(tier.end);
    const average = tier.total / tier.days;
    for (let dateOrdinal = begin; dateOrdinal <= end; dateOrdinal += 1) {
      const count =
        mode === "tier mode"
          ? average
          : records
              .filter((record) => ordinal(record.saleDate) === dateOrdinal)
              .reduce((sum, record) => sum + record.ticketCount, 0);
      daily.push({ dateOrdinal, count, price: tier.price });
    }
  });
  return applyCap(records, daily);
}

export function projectByDayOutcome(
  records: readonly TicketTierSalesRecord[],
  tierStartDates: Readonly<Record<string, string>>,
): SalesOutcome {
  return Object.keys(tierStartDates).length === 0
    ? recordedSalesOutcome(records)
    : project(records, tierStartDates, "day mode");
}

export function projectByTierOutcome(
  records: readonly TicketTierSalesRecord[],
  tierStartDates: Readonly<Record<string, string>>,
): SalesOutcome {
  return Object.keys(tierStartDates).length === 0
    ? recordedSalesOutcome(records)
    : project(records, tierStartDates, "tier mode");
}

export type ProjectionVerification = {
  latestSeason: string;
  previousSeason: string;
  actual: { totalCount: number; salesYen: number };
  byDay: {
    countDifferencePercent: number | null;
    salesDifferencePercent: number | null;
  };
  byTier: {
    countDifferencePercent: number | null;
    salesDifferencePercent: number | null;
  };
};

export function verifyProjection(
  records: readonly TicketTierSalesRecord[],
): ProjectionVerification | null {
  const seasons = [...new Set(records.map((record) => record.season))].sort(
    (left, right) => Number(right.slice(0, 4)) - Number(left.slice(0, 4)),
  );
  if (seasons.length < 2) return null;

  const latest = records.filter((record) => record.season === seasons[0]);
  const previous = records.filter((record) => record.season === seasons[1]);
  const latestTiers = buildTiers(latest, {});
  const previousTiers = buildTiers(previous, {});
  if (
    latestTiers.some(
      (tier, index) => index > 0 && tier.start === latestTiers[index - 1].start,
    ) ||
    previousTiers.some(
      (tier, index) => index > 0 && tier.start === previousTiers[index - 1].start,
    )
  )
    return null;
  const actualCount = latest.reduce(
    (sum, record) => sum + record.ticketCount,
    0,
  );
  const actualSales = latest.reduce(
    (sum, record) => sum + record.ticketCount * record.priceYen,
    0,
  );
  const predicted = (mode: ProjectionMode) => {
    const latestStart = ordinal(latestTiers[0].start);
    const previousStart = ordinal(previousTiers[0].start);
    let count = 0;
    let sales = 0;
    latestTiers.forEach((tier, index) => {
      const start = ordinal(tier.start);
      const end =
        index + 1 < latestTiers.length
          ? ordinal(latestTiers[index + 1].start) - 1
          : ordinal(tier.end);
      const previousTier = previousTiers.find(
        (item) => item.name === tier.name,
      );
      for (let dateOrdinal = start; dateOrdinal <= end; dateOrdinal += 1) {
        const amount =
          mode === "tier mode"
            ? (previousTier?.total ?? 0) / (previousTier?.days ?? 1)
            : previous
                .filter(
                  (record) =>
                    ordinal(record.saleDate) - previousStart ===
                    dateOrdinal - latestStart,
                )
                .reduce((sum, record) => sum + record.ticketCount, 0);
        count += amount;
        sales += amount * tier.price;
      }
    });
    return { count, sales };
  };
  const byDay = predicted("day mode");
  const byTier = predicted("tier mode");
  const difference = (value: number, actual: number) =>
    actual === 0 ? null : ((value - actual) / actual) * 100;
  return {
    latestSeason: seasons[0],
    previousSeason: seasons[1],
    actual: { totalCount: actualCount, salesYen: actualSales },
    byDay: {
      countDifferencePercent: difference(byDay.count, actualCount),
      salesDifferencePercent: difference(byDay.sales, actualSales),
    },
    byTier: {
      countDifferencePercent: difference(byTier.count, actualCount),
      salesDifferencePercent: difference(byTier.sales, actualSales),
    },
  };
}
