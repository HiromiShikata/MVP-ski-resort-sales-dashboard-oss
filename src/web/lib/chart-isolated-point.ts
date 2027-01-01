import { createElement, type ReactElement } from "react";

export function isolatedPointDot<Row extends object>(
  rows: readonly Row[],
  dataKey: keyof Row & string,
  color: string,
): (props: { cx?: number; cy?: number; index?: number }) => ReactElement | null {
  return ({ cx, cy, index }) => {
    if (
      typeof cx !== "number" ||
      typeof cy !== "number" ||
      typeof index !== "number" ||
      index < 0 ||
      index >= rows.length
    ) {
      return null;
    }

    const value = rows[index][dataKey];
    const previousValue = index === 0 ? null : rows[index - 1]?.[dataKey];
    const nextValue = index === rows.length - 1 ? null : rows[index + 1]?.[dataKey];

    if (value == null || previousValue != null || nextValue != null) {
      return null;
    }

    return createElement("circle", {
      key: `isolated-point-${index}`,
      cx,
      cy,
      r: 3,
      fill: color,
    });
  };
}
