import type { ScreenKey } from "../../home/domain/screens";

export type AiQuestionExampleInput = {
  screenKey: ScreenKey;
  values: Readonly<Record<string, string | number>>;
};

const questionPrefixes: Readonly<Record<string, readonly string[]>> = {
  "facility-comparison": ["この売上", "この来場者数", "この前年比"],
  "daily-sales-weather": ["この売上", "この平均売上", "この天気"],
  "advance-ticket-lead-time": ["この前売り比率", "この今シーズンの枚数", "この昨年の枚数"],
  "ad-site-access": ["この広告費", "このサイト訪問数", "この前売り購入数"],
};

export function buildAiQuestionExamples({ screenKey, values }: AiQuestionExampleInput): string[] {
  const entries = Object.values(values).map(String).filter((value) => value !== "");
  if (entries.length === 0) return [];
  const prefixes = questionPrefixes[screenKey] ?? ["この値", "この値", "この値"];
  return prefixes.map((prefix, index) => `${prefix}（${entries[index % entries.length]}）について教えて`);
}
