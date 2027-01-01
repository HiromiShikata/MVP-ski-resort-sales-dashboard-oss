import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isolatedPointDot } from "./chart-isolated-point";

type ChartRow = { value: number | null };

describe("isolatedPointDot", () => {
  it("renders circles only for isolated non-null values", () => {
    const cases: Array<{
      rows: readonly ChartRow[];
      dataKey: keyof ChartRow & string;
      index: number;
      expectCircle: boolean;
    }> = [
      { rows: [{ value: null }, { value: 5 }, { value: null }], dataKey: "value", index: 1, expectCircle: true },
      { rows: [{ value: 5 }, { value: 8 }, { value: null }], dataKey: "value", index: 1, expectCircle: false },
      { rows: [{ value: null }, { value: null }, { value: null }], dataKey: "value", index: 1, expectCircle: false },
      { rows: [{ value: 5 }, { value: null }, { value: null }], dataKey: "value", index: 0, expectCircle: true },
      { rows: [{ value: null }, { value: null }, { value: 5 }], dataKey: "value", index: 2, expectCircle: true },
      { rows: [{ value: 5 }, { value: 8 }, { value: null }], dataKey: "value", index: 0, expectCircle: false },
      { rows: [{ value: null }, { value: 5 }, { value: 8 }], dataKey: "value", index: 2, expectCircle: false },
    ];

    for (const { rows, dataKey, index, expectCircle } of cases) {
      const element = isolatedPointDot(rows, dataKey, "#2F5E9E")({
        cx: 10,
        cy: 20,
        index,
      });
      const markup = element === null ? "" : renderToStaticMarkup(element);
      expect(markup.includes("<circle")).toBe(expectCircle);
    }
  });
});
