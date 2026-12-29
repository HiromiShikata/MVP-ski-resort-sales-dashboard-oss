export const OPERATOR_ERROR_KINDS = [
  "uncaught_exception",
  "webhook_failed",
  "price_mismatch",
] as const;

export type OperatorErrorKind = (typeof OPERATOR_ERROR_KINDS)[number];

export type OperatorErrorEvent = {
  id: string;
  occurredAt: string;
  kind: OperatorErrorKind;
  message: string;
  requestPath: string | null;
  notifiedAt: string | null;
};

export interface OperatorErrorEventStore {
  save(event: OperatorErrorEvent): Promise<void>;
  listUnnotified(kind: OperatorErrorKind | null): Promise<OperatorErrorEvent[]>;
  markNotified(input: { id: string; notifiedAt: string }): Promise<void>;
}
