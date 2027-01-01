import { cleanup, render } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { Bar, BarChart, Legend } from "recharts";
import { keepLegendOrder } from "./chart-legend";

const declaredNames = ["Zeta channel", "Alpha channel", "Mid channel"];
const data = [{ period: "2026-12", "Zeta channel": 1, "Alpha channel": 2, "Mid channel": 3 }];

const renderLegendNames = (itemSorter?: typeof keepLegendOrder): string[] => {
  const { container } = render(
    <BarChart width={600} height={300} data={data}>
      {declaredNames.map((name) => (
        <Bar key={name} dataKey={name} name={name} />
      ))}
      <Legend itemSorter={itemSorter} />
    </BarChart>,
  );
  const items = container.querySelectorAll(".recharts-legend-item-text");
  return Array.from(items, (item) => item.textContent ?? "");
};

describe("keepLegendOrder", () => {
  afterEach(() => cleanup());

  it("keeps the declared series order in the rendered legend", () => {
    expect(renderLegendNames(keepLegendOrder)).toEqual(declaredNames);
  });

  it("shows that Recharts' default sorter reorders these names, so the case above is meaningful", () => {
    expect(renderLegendNames()).toEqual(["Alpha channel", "Mid channel", "Zeta channel"]);
  });
});
