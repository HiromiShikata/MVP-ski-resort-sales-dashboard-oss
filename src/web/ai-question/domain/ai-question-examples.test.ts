import { describe, expect, it } from "vitest";
import { buildAiQuestionExamples, type AiQuestionExampleInput } from "./ai-question-examples";

const cases: readonly {
  name: string;
  input: AiQuestionExampleInput;
}[] = [
  {
    name: "facility comparison",
    input: {
      screenKey: "facility-comparison",
      values: { sales: "120万円", visitors: "300人", yearOverYear: "＋8%" },
    },
  },
  {
    name: "daily sales and weather",
    input: {
      screenKey: "daily-sales-weather",
      values: { totalSales: "85万円", averageSales: "12万円", weather: "晴" },
    },
  },
  {
    name: "advance ticket lead time",
    input: {
      screenKey: "advance-ticket-lead-time",
      values: { earlyShare: "40%", thisSeason: "240枚", lastSeason: "200枚" },
    },
  },
  {
    name: "ad and site access",
    input: {
      screenKey: "ad-site-access",
      values: { spend: "10万円", sessions: "500件", purchases: "30件" },
    },
  },
];

describe("buildAiQuestionExamples", () => {
  it.each(cases)("returns three answerable examples for $name", ({ input }) => {
    const examples = buildAiQuestionExamples(input);
    const values = Object.values(input.values).map(String);

    expect(examples).toHaveLength(3);
    expect(examples.every((example) => values.some((value) => example.includes(value)))).toBe(true);
  });

  it("returns no examples before the open screen has values", () => {
    expect(
      buildAiQuestionExamples({ screenKey: "facility-comparison", values: {} }),
    ).toEqual([]);
  });
});
