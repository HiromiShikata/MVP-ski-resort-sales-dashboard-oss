import type { TenantSubscription } from "../subscription/subscription";

export function selectTenantsDueForDeletion(input: { subscriptions: TenantSubscription[]; now: Date }): string[] {
  return input.subscriptions.filter((subscription) => subscription.status === "canceled" && subscription.dataDeletionDueAt !== null && Date.parse(subscription.dataDeletionDueAt) <= input.now.getTime()).map((subscription) => subscription.tenantId);
}

export interface TenantDeletionStore { deleteAllTenantRows(tenantId: string, deletedAt: string): Promise<void> }
