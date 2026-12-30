import type { AdSiteAccessRecord } from "../../../domain/ad-site-access/ad-site-access";

export function buildAdSiteAccessInputExamples(record: AdSiteAccessRecord | undefined): readonly string[] {
  if (record === undefined) return [];
  const format = new Intl.NumberFormat("ja-JP");
  const values = [["日付", record.recordDate], ["広告費", format.format(record.adCostYen)], ["サイトのアクセス数", format.format(record.siteSessionCount)]]
    .filter((entry): entry is [string, string] => entry[1] !== "" && entry[1] !== "—");
  return values.length < 3 ? [] : values.slice(0, 3).map(([label, value]) => `「${label}」の「${value}」について教えて`);
}
