import type { AdSiteAccessRecord } from "../../../domain/ad-site-access/ad-site-access";
import { adSiteAccessChannelNames } from "./ad-site-access-channel-names";

export function buildAdSiteAccessInputExamples(record: AdSiteAccessRecord | undefined): readonly string[] {
  if (record === undefined) return [];
  if (record.recordDate === "" || record.recordDate === "—") return [];
  const date = record.recordDate;
  const channelName = adSiteAccessChannelNames[record.channel ?? ""];
  if (channelName === undefined) return ["いちばん新しい登録の日付はいつですか"];
  return [
    "いちばん新しい登録の日付はいつですか",
    ...(record.adCostYen === null ? [] : [`${date}の${channelName}の広告費はいくらですか`]),
    `${date}の${channelName}のサイトのアクセス数はいくつですか`,
  ];
}
