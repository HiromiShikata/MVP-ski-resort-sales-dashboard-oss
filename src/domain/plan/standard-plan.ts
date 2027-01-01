export const taxExcludedYen = (taxIncludedYen: number): number => Math.round(taxIncludedYen / 1.1);

export type StandardPlanLimits = { facilities: number; users: number; aiQuestionsPerUtcMonth: number };
export type StandardPlanSettings = { priceYenTaxIncluded: number; limits: StandardPlanLimits };

export function createStandardPlan(settings: StandardPlanSettings) {
  return {
    code: "standard",
    name: "スタンダード",
    priceYenTaxIncluded: settings.priceYenTaxIncluded,
    priceYenTaxExcluded: taxExcludedYen(settings.priceYenTaxIncluded),
    limits: settings.limits,
  } as const;
}

export type PlanCode = "standard";
export type Plan = ReturnType<typeof createStandardPlan>;
