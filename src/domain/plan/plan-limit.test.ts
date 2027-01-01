import { describe, expect, it } from "vitest";
import { createStandardPlan } from "./standard-plan";

const PLAN = createStandardPlan({ priceYenTaxIncluded: 1100, limits: { facilities: 2, users: 3, aiQuestionsPerUtcMonth: 4 } });
import { decidePlanLimit, utcMonthKey } from "./plan-limit";

describe("decidePlanLimit", () => {
  it.each([
    { kind: "facility" as const, currentCount: 0, expected: { allowed: true } },
    { kind: "facility" as const, currentCount: 1, expected: { allowed: true } },
    { kind: "facility" as const, currentCount: 2, expected: { allowed: false, error: "plan_limit_exceeded" } },
    { kind: "user" as const, currentCount: 2, expected: { allowed: true } },
    { kind: "user" as const, currentCount: 3, expected: { allowed: false, error: "plan_limit_exceeded" } },
    { kind: "ai_question" as const, currentCount: 3, expected: { allowed: true } },
    { kind: "ai_question" as const, currentCount: 4, expected: { allowed: false, error: "plan_limit_exceeded" } },
  ])("decides $kind at count $currentCount", ({ kind, currentCount, expected }) => {
    expect(decidePlanLimit({ plan: PLAN, kind, currentCount })).toEqual(expected);
  });
});

describe("utcMonthKey", () => {
  it.each([
    { now: new Date("2026-01-01T00:00:00.000Z"), expected: "2026-01" },
    { now: new Date("2026-12-31T23:59:59.999Z"), expected: "2026-12" },
    { now: new Date("2027-01-01T00:00:00.000Z"), expected: "2027-01" },
  ])("uses the UTC month", ({ now, expected }) => {
    expect(utcMonthKey(now)).toBe(expected);
  });
});
