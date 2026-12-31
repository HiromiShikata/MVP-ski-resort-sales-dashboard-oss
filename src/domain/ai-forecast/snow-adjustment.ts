import type { DailySalesTotal } from "./sales-forecast";

export type ObservedSnowDepth = { date: string; snowDepthCentimeters: number | null };

export function calculateSnowEffectPercent(history: readonly DailySalesTotal[], observed: readonly ObservedSnowDepth[]): number | null {
  const depthByDate = new Map(observed.map((day) => [day.date, day.snowDepthCentimeters]));
  const snowDays: number[] = [];
  const clearDays: number[] = [];
  for (const day of history) {
    if (!depthByDate.has(day.date)) continue;
    const depth = depthByDate.get(day.date);
    if (depth === undefined) continue;
    if (depth !== null && depth > 0) snowDays.push(day.salesYen);
    if (depth === 0 || depth === null) clearDays.push(day.salesYen);
  }
  if (snowDays.length === 0 || clearDays.length === 0) return null;
  const snowAverage = snowDays.reduce((sum, salesYen) => sum + salesYen, 0) / snowDays.length;
  const clearAverage = clearDays.reduce((sum, salesYen) => sum + salesYen, 0) / clearDays.length;
  if (clearAverage === 0) return null;
  return Math.round(((snowAverage / clearAverage) - 1) * 100);
}
