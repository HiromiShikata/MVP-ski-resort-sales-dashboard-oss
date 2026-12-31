import type { AreaVisitorForecast } from "./area-visitor-forecast";

export type MonthlyVisitorAverage = {
  month: number;
  averageThousand: number;
};

type History = AreaVisitorForecast["history"];

export function averageVisitorsByMonth(
  history: History,
): MonthlyVisitorAverage[] {
  const totals = new Map<number, { sum: number; count: number }>();
  for (const season of history) {
    for (const item of season.months) {
      const total = totals.get(item.month) ?? { sum: 0, count: 0 };
      totals.set(item.month, {
        sum: total.sum + item.visitorsThousand,
        count: total.count + 1,
      });
    }
  }
  return [...totals]
    .map(([month, total]) => ({
      month,
      averageThousand: Math.round((total.sum / total.count) * 10) / 10,
    }))
    .sort(
      (left, right) =>
        right.averageThousand - left.averageThousand || left.month - right.month,
    );
}
