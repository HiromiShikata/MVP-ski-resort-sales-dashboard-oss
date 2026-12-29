import type { Plan } from "./standard-plan";

export type PlanLimitKind = "facility" | "user" | "ai_question";
export type PlanLimitDecision = { allowed: true } | { allowed: false; error: "plan_limit_exceeded" };

export function decidePlanLimit(input: { plan: Plan; kind: PlanLimitKind; currentCount: number }): PlanLimitDecision {
  const limit = input.kind === "facility"
    ? input.plan.limits.facilities
    : input.kind === "user"
      ? input.plan.limits.users
      : input.plan.limits.aiQuestionsPerUtcMonth;
  return input.currentCount + 1 <= limit ? { allowed: true } : { allowed: false, error: "plan_limit_exceeded" };
}

export function utcMonthKey(now: Date): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}
