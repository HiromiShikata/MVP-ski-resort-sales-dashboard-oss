import { describe, expect, it } from "vitest";
import { selectTenantsDueForDeletion } from "./tenant-deletion";
import type { TenantSubscription } from "../subscription/subscription";

const base = (tenantId: string, status: TenantSubscription["status"], dataDeletionDueAt: string | null): TenantSubscription => ({
  tenantId, planCode: "standard", status, stripeCustomerId: null, stripeSubscriptionId: null, currentPeriodEnd: null,
  cancelAtPeriodEnd: false, endedAt: null, dataDeletionDueAt, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
});

describe("selectTenantsDueForDeletion", () => {
  it("selects canceled tenants at or past their due date in input order", () => {
    const now = new Date("2026-12-28T15:30:00.000Z");
    expect(selectTenantsDueForDeletion({ subscriptions: [
      base("past", "canceled", "2026-12-28T15:29:59.999Z"),
      base("active", "active", "2020-01-01T00:00:00.000Z"),
      base("boundary", "canceled", now.toISOString()),
      base("future", "canceled", "2026-12-28T15:30:00.001Z"),
      base("unset", "canceled", null),
    ], now })).toEqual(["past", "boundary"]);
  });
});
