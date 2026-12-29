export const AUDIT_LOG_ACTIONS = [
  "login.succeeded",
  "login.failed",
  "tenant_data.exported",
  "subscription.cancel_requested",
  "subscription.cancel_withdrawn",
] as const;

export type AuditLogAction = (typeof AUDIT_LOG_ACTIONS)[number];

export type AuditLog = {
  id: string;
  tenantId: string;
  actorUserId: string | null;
  actorLoginId: string | null;
  action: AuditLogAction;
  target: string | null;
  ipAddress: string | null;
  createdAt: string;
};

export interface AuditLogStore {
  append(log: AuditLog): Promise<void>;
  listPage(input: {
    tenantId: string;
    after: { createdAt: string; id: string } | null;
    limit: number;
  }): Promise<AuditLog[]>;
}
