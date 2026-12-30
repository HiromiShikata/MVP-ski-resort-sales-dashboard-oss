import type { ScreenKey } from "../../home/domain/screens";

export type AiQuestionExampleValue = { label: string; value: string };

export function buildAiQuestionExamples(_screenKey: ScreenKey, values: readonly AiQuestionExampleValue[]): string[] {
  return values.length === 3
    ? values.map(({ label, value }) => `「${label}」の「${value}」について教えて`)
    : [];
}
