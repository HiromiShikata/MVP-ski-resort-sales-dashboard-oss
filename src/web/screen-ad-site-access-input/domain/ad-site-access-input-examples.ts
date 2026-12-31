import type { AdSiteAccessRecord } from "../../../domain/ad-site-access/ad-site-access";

export function buildAdSiteAccessInputExamples(record: AdSiteAccessRecord | undefined): readonly string[] {
  if (record === undefined) return [];
  if (record.recordDate === "" || record.recordDate === "—") return [];
  const date = record.recordDate;
  return [
    "いちばん新しい登録の日付はいつですか",
    `${date}の広告費はいくらですか`,
    `${date}のサイトのアクセス数はいくつですか`,
  ];
}
