import { describe, expect, it } from "vitest";
import { createStandardPlan, taxExcludedYen } from "./standard-plan";

const plan = createStandardPlan({ priceYenTaxIncluded: 1100, limits: { facilities: 2, users: 3, aiQuestionsPerUtcMonth: 4 } });

describe("createStandardPlan", () => {
  it("builds the standard plan from the given price and limits", () => {
    expect(plan).toEqual({
      code: "standard",
      name: "スタンダード",
      priceYenTaxIncluded: 1100,
      priceYenTaxExcluded: 1000,
      limits: { facilities: 2, users: 3, aiQuestionsPerUtcMonth: 4 },
    });
  });

  it("derives the tax-excluded amount from the tax-included amount", () => {
    expect(plan.priceYenTaxExcluded).toBe(taxExcludedYen(plan.priceYenTaxIncluded));
  });

  it.each([
    { taxIncludedYen: 1100, expected: 1000 },
    { taxIncludedYen: 1, expected: 1 },
    { taxIncludedYen: 2, expected: 2 },
  ])("derives tax-excluded yen for $taxIncludedYen", ({ taxIncludedYen, expected }) => {
    expect(taxExcludedYen(taxIncludedYen)).toBe(expected);
  });
});
