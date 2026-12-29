import type { SubscriptionStatus } from "./subscription";

export const REQUEST_CATEGORIES = ["business", "export", "checkout", "account-security", "subscription"] as const;
export type RequestCategory = (typeof REQUEST_CATEGORIES)[number];
export type SubscriptionAccessDecision = { allowed: true } | { allowed: false; error: "subscription_inactive" };

export function decideSubscriptionAccess(input: { category: RequestCategory; status: SubscriptionStatus | null; isSuperAdmin: boolean }): SubscriptionAccessDecision {
  if (input.isSuperAdmin || input.category === "account-security" || input.category === "subscription" || input.category === "checkout") {
    return { allowed: true };
  }
  if (input.status === "active" || (input.category === "export" && input.status === "canceled")) return { allowed: true };
  return { allowed: false, error: "subscription_inactive" };
}
