import { describe, expect, it } from "vitest";
import { AUDIT_LOG_ACTIONS } from "./auditLog";

describe("audit log actions", () => it("exposes exactly the approved actions", () => expect(AUDIT_LOG_ACTIONS).toEqual(["login.succeeded", "login.failed", "tenant_data.exported", "subscription.cancel_requested", "subscription.cancel_withdrawn"])));
