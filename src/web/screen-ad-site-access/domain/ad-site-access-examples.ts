import type { ChannelRow } from "./ad-site-access-data";

export function buildAdSiteAccessExamples(rows: readonly ChannelRow[]): readonly string[] {
  const candidates = [
    rows.some((row) => row.cost !== null) ? "広告費がいちばん大きい経路はどれですか" : null,
    rows.some((row) => row.clicks !== null) ? "クリックがいちばん多い経路はどれですか" : null,
    rows.some((row) => row.advancePurchases !== null) ? "前売り購入がいちばん多い経路はどれですか" : null,
    rows.some((row) => row.impressions !== null) ? "表示回数がいちばん多い経路はどれですか" : null,
    rows.some((row) => row.siteVisits !== null) ? "サイト訪問がいちばん多い経路はどれですか" : null,
  ];
  return candidates.filter((value): value is string => value !== null).slice(0, 3);
}
