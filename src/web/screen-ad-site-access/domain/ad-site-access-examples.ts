import type { ChannelRow } from "./ad-site-access-data";

export function buildAdSiteAccessExamples(rows: readonly ChannelRow[]): readonly string[] {
  const candidates = [
    rows.some((row) => row.cost !== null) ? "費用がいちばん大きいチャネルはどれですか" : null,
    rows.some((row) => row.clicks !== null) ? "クリックがいちばん多いチャネルはどれですか" : null,
    rows.some((row) => row.advancePurchases !== null) ? "前売り購入がいちばん多いチャネルはどれですか" : null,
    rows.some((row) => row.impressions !== null) ? "表示回数がいちばん多いチャネルはどれですか" : null,
    rows.some((row) => row.siteVisits !== null) ? "サイト訪問がいちばん多いチャネルはどれですか" : null,
  ];
  return candidates.filter((value): value is string => value !== null).slice(0, 3);
}
