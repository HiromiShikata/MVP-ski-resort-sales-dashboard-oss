import { describe, expect, it } from "vitest";
import { averageVisitorsByMonth } from "./monthly-visitor-average";
import type { AreaVisitorForecast } from "./area-visitor-forecast";

type History = AreaVisitorForecast["history"];

describe("averageVisitorsByMonth", () => {
  it("averages each month over the seasons that have it and sorts from the most visitors", () => {
    const cases: { name: string; history: History; expected: { month: number; averageThousand: number }[] }[] = [
      {
        name: "two seasons with different months",
        history: [
          { season: "2016-17", months: [{ month: 12, visitorsThousand: 95 }, { month: 1, visitorsThousand: 252 }], totalThousand: 347 },
          { season: "2017-18", months: [{ month: 12, visitorsThousand: 120 }, { month: 1, visitorsThousand: 275 }, { month: 2, visitorsThousand: 288 }], totalThousand: 683 },
        ],
        expected: [
          { month: 1, averageThousand: 263.5 },
          { month: 2, averageThousand: 288 },
          { month: 12, averageThousand: 107.5 },
        ].sort((left, right) => right.averageThousand - left.averageThousand),
      },
      {
        name: "equal averages are ordered by month",
        history: [{ season: "2016-17", months: [{ month: 3, visitorsThousand: 100 }, { month: 2, visitorsThousand: 100 }], totalThousand: 200 }],
        expected: [
          { month: 2, averageThousand: 100 },
          { month: 3, averageThousand: 100 },
        ],
      },
      {
        name: "no season",
        history: [],
        expected: [],
      },
    ];
    for (const { history, expected } of cases) {
      expect(averageVisitorsByMonth(history)).toEqual(expected);
    }
  });
});
