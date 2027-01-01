import { describe, expect, it } from "vitest";
import { getOperatorErrorNotificationTiming } from "./notificationTiming";

describe("operator error notification timing", () => it.each([
  { kind: "webhook_failed" as const, expected: "immediate" }, { kind: "price_mismatch" as const, expected: "immediate" }, { kind: "uncaught_exception" as const, expected: "daily" },
])("routes $kind to $expected", ({ kind, expected }) => expect(getOperatorErrorNotificationTiming(kind)).toBe(expected)));
