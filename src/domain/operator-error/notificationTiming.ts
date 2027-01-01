import type { OperatorErrorKind } from "./operatorErrorEvent";

export type OperatorErrorNotificationTiming = "immediate" | "daily";

export function getOperatorErrorNotificationTiming(
  kind: OperatorErrorKind,
): OperatorErrorNotificationTiming {
  return kind === "uncaught_exception" ? "daily" : "immediate";
}
