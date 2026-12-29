import type { RevenueGrowthRatioRow } from "./area-visitor-forecast";

export type RevenueGrowthCheckRow = {
  fiscalYear: string;
  preseasonGrowthPercent: number;
  visitorsGrowthPercent: number;
  sameAsLastYearGrowthPercent: number | null;
  actualGrowthPercent: number;
};

export type MeanAbsoluteDifferencePoint = {
  preseason: number;
  visitors: number;
  sameAsLastYear: number;
};

export type PreseasonMissedYear = {
  fiscalYear: string;
  preseasonErrorPoint: number;
  sameAsLastYearErrorPoint: number;
};

export type RevenueGrowthCheckView = {
  rows: RevenueGrowthCheckRow[];
  preseasonMissedYears: PreseasonMissedYear[];
  comparison: {
    fromFiscalYear: string;
    toFiscalYear: string;
    yearCount: number;
    meanAbsoluteDifferencePoint: MeanAbsoluteDifferencePoint;
  } | null;
};

export function growthPercentFromRatio(ratio: number): number {
  return Math.round((ratio - 1) * 1000) / 10;
}

function roundPoint(value: number): number {
  return Math.round(value * 1000) / 10;
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function summarizeRevenueGrowthCheck(
  rows: readonly RevenueGrowthRatioRow[],
): RevenueGrowthCheckView {
  const viewRows = rows.map((row) => ({
    fiscalYear: row.fiscalYear,
    preseasonGrowthPercent: growthPercentFromRatio(row.predictedGrowthPreseasonRatio),
    visitorsGrowthPercent: growthPercentFromRatio(row.predictedGrowthVisitorsRatio),
    sameAsLastYearGrowthPercent:
      row.predictedGrowthNaiveRatio === null
        ? null
        : growthPercentFromRatio(row.predictedGrowthNaiveRatio),
    actualGrowthPercent: growthPercentFromRatio(row.actualGrowthRatio),
  }));
  const comparable = rows.flatMap((row) =>
    row.predictedGrowthNaiveRatio === null
      ? []
      : [{ row, naiveRatio: row.predictedGrowthNaiveRatio }],
  );
  const first = comparable[0];
  const last = comparable.at(-1);
  const preseasonMissedYears = comparable.flatMap(
    ({ row, naiveRatio }): PreseasonMissedYear[] => {
      const preseasonError = Math.abs(
        row.predictedGrowthPreseasonRatio - row.actualGrowthRatio,
      );
      const sameAsLastYearError = Math.abs(naiveRatio - row.actualGrowthRatio);
      return preseasonError > sameAsLastYearError
        ? [
            {
              fiscalYear: row.fiscalYear,
              preseasonErrorPoint: roundPoint(preseasonError),
              sameAsLastYearErrorPoint: roundPoint(sameAsLastYearError),
            },
          ]
        : [];
    },
  );
  if (first === undefined || last === undefined) {
    return { rows: viewRows, preseasonMissedYears, comparison: null };
  }
  const differences = (
    select: (item: (typeof comparable)[number]) => number,
  ) =>
    mean(
      comparable.map((item) => Math.abs(select(item) - item.row.actualGrowthRatio)),
    );
  return {
    rows: viewRows,
    preseasonMissedYears,
    comparison: {
      fromFiscalYear: first.row.fiscalYear,
      toFiscalYear: last.row.fiscalYear,
      yearCount: comparable.length,
      meanAbsoluteDifferencePoint: {
        preseason: roundPoint(
          differences((item) => item.row.predictedGrowthPreseasonRatio),
        ),
        visitors: roundPoint(
          differences((item) => item.row.predictedGrowthVisitorsRatio),
        ),
        sameAsLastYear: roundPoint(differences((item) => item.naiveRatio)),
      },
    },
  };
}
