import type { ChannelRow } from "./ad-site-access-data";

function question(label: string, value: string): string {
  return `「${label}」の「${value}」について教えて`;
}

export function buildAdSiteAccessExamples(rows: readonly ChannelRow[]): readonly string[] {
  const format = new Intl.NumberFormat("ja-JP");
  const candidates = rows.flatMap((row) => [
    row.cost === null ? null : question("費用", `¥${format.format(row.cost)}`),
    row.impressions === null ? null : question("表示回数", format.format(row.impressions)),
    row.clicks === null ? null : question("クリック", format.format(row.clicks)),
    row.siteVisits === null ? null : question("サイト訪問", format.format(row.siteVisits)),
    row.advancePurchases === null ? null : question("前売り購入", format.format(row.advancePurchases)),
  ]).filter((value): value is string => value !== null);
  return [...new Set(candidates)].slice(0, 3);
}
