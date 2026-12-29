import { describe, expect, it } from "vitest";
import { REQUEST_CATEGORIES, decideSubscriptionAccess } from "./subscription-access";
import type { RequestCategory } from "./subscription-access";
import type { SubscriptionStatus } from "./subscription";

const statuses: (SubscriptionStatus | null)[] = [null, "pending_payment", "active", "past_due", "canceled"];
const expectedByCategory: Record<RequestCategory, Record<string, boolean>> = {
  business: { null: false, pending_payment: false, active: true, past_due: false, canceled: false },
  export: { null: false, pending_payment: false, active: true, past_due: false, canceled: true },
  checkout: { null: true, pending_payment: true, active: true, past_due: true, canceled: true },
  "account-security": { null: true, pending_payment: true, active: true, past_due: true, canceled: true },
  subscription: { null: true, pending_payment: true, active: true, past_due: true, canceled: true },
};

describe("decideSubscriptionAccess", () => {
  it.each(REQUEST_CATEGORIES.flatMap((category) => statuses.map((status) => ({ category, status }))))(
    "applies the access matrix for $category and $status",
    ({ category, status }) => {
      const allowed = expectedByCategory[category][status ?? "null"];
      expect(decideSubscriptionAccess({ category, status, isSuperAdmin: false })).toEqual(
        allowed ? { allowed: true } : { allowed: false, error: "subscription_inactive" },
      );
    },
  );

  it.each(REQUEST_CATEGORIES.flatMap((category) => statuses.map((status) => ({ category, status }))))(
    "allows SuperAdmin for $category and $status",
    ({ category, status }) => {
      expect(decideSubscriptionAccess({ category, status, isSuperAdmin: true })).toEqual({ allowed: true });
    },
  );

  it("exposes every request category", () => {
    expect(REQUEST_CATEGORIES).toEqual(["business", "export", "checkout", "account-security", "subscription"]);
  });
});
