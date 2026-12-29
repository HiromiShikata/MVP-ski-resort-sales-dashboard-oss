import { describe, expect, it } from "vitest";
import { SUBSCRIPTION_STATUSES, createPendingSubscription, dataDeletionDueAt, mapStripeSubscriptionStatus } from "./subscription";

const NOW = new Date("2026-12-28T15:30:00.000Z");

describe("createPendingSubscription", () => {
  it("creates a pending standard subscription with the supplied timestamp", () => {
    expect(createPendingSubscription({ tenantId: "tenant-1", now: NOW })).toEqual({
      tenantId: "tenant-1", planCode: "standard", status: "pending_payment",
      stripeCustomerId: null, stripeSubscriptionId: null, currentPeriodEnd: null,
      cancelAtPeriodEnd: false, endedAt: null, dataDeletionDueAt: null,
      createdAt: NOW.toISOString(), updatedAt: NOW.toISOString(),
    });
  });
});

describe("mapStripeSubscriptionStatus", () => {
  it.each([
    { stripeStatus: "active", hasPaidBefore: false, expected: "active" },
    { stripeStatus: "past_due", hasPaidBefore: true, expected: "past_due" },
    { stripeStatus: "unpaid", hasPaidBefore: true, expected: "past_due" },
    { stripeStatus: "incomplete", hasPaidBefore: true, expected: "past_due" },
    { stripeStatus: "paused", hasPaidBefore: true, expected: "past_due" },
    { stripeStatus: "past_due", hasPaidBefore: false, expected: "pending_payment" },
    { stripeStatus: "unpaid", hasPaidBefore: false, expected: "pending_payment" },
    { stripeStatus: "incomplete", hasPaidBefore: false, expected: "pending_payment" },
    { stripeStatus: "paused", hasPaidBefore: false, expected: "pending_payment" },
    { stripeStatus: "canceled", hasPaidBefore: true, expected: "canceled" },
    { stripeStatus: "incomplete_expired", hasPaidBefore: false, expected: "canceled" },
  ])("maps $stripeStatus before-paid=$hasPaidBefore", ({ stripeStatus, hasPaidBefore, expected }) => {
    expect(mapStripeSubscriptionStatus({ stripeStatus, hasPaidBefore })).toBe(expected);
  });

  it("rejects an unknown Stripe status", () => {
    expect(() => mapStripeSubscriptionStatus({ stripeStatus: "trialing", hasPaidBefore: false })).toThrowError("unknown stripe subscription status");
  });

  it("declares exactly the supported domain statuses", () => {
    expect(SUBSCRIPTION_STATUSES).toEqual(["pending_payment", "active", "past_due", "canceled"]);
  });
});

describe("dataDeletionDueAt", () => {
  it("sets the deletion due date exactly 90 days after ending", () => {
    const endedAt = new Date("2026-12-28T15:30:00.000Z");
    expect(dataDeletionDueAt(endedAt)).toBe("2027-03-28T15:30:00.000Z");
  });
});
