export const SUBSCRIPTION_STATUSES = ["pending_payment", "active", "past_due", "canceled"] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export interface TenantSubscription {
  tenantId: string;
  planCode: "standard";
  status: SubscriptionStatus;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  endedAt: string | null;
  dataDeletionDueAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function createPendingSubscription(input: { tenantId: string; now: Date }): TenantSubscription {
  const timestamp = input.now.toISOString();
  return {
    tenantId: input.tenantId,
    planCode: "standard",
    status: "pending_payment",
    stripeCustomerId: null,
    stripeSubscriptionId: null,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    endedAt: null,
    dataDeletionDueAt: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function mapStripeSubscriptionStatus(input: { stripeStatus: string; hasPaidBefore: boolean }): SubscriptionStatus {
  if (input.stripeStatus === "active") return "active";
  if (["past_due", "unpaid", "incomplete", "paused"].includes(input.stripeStatus)) {
    return input.hasPaidBefore ? "past_due" : "pending_payment";
  }
  if (["canceled", "incomplete_expired"].includes(input.stripeStatus)) return "canceled";
  throw new Error("unknown stripe subscription status");
}

export function dataDeletionDueAt(endedAt: Date): string {
  return new Date(endedAt.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString();
}

export interface TenantSubscriptionStore {
  findByTenantId(tenantId: string): Promise<TenantSubscription | null>;
  save(subscription: TenantSubscription): Promise<void>;
}

export interface StripeEventStore {
  recordIfNew(input: { id: string; type: string; receivedAt: string }): Promise<boolean>;
}
