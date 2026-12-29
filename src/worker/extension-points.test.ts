import { describe, expect, it } from "vitest";
import { handleSignUp } from "./sign-up/handler";
import { handleSubscription } from "./subscription/handler";
import { handlePasswordReset } from "./password-reset/handler";
import { handleTwoFactor } from "./two-factor/handler";
import { handleOidc } from "./oidc/handler";
import { handleAuditLog } from "./audit-log/handler";
import { handleTenantData } from "./tenant-data/handler";

const request = new Request("https://example.test/api/unknown");
const env = {} as never;
const context = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;

describe("SaaS extension handlers", () => {
  it.each([
    ["sign-up", handleSignUp], ["subscription", handleSubscription],
    ["password reset", handlePasswordReset], ["two-factor", handleTwoFactor],
    ["OIDC", handleOidc], ["audit log", handleAuditLog], ["tenant data", handleTenantData],
  ])("%s is a no-op until implemented", async (_name, handler) => {
    await expect(handler(request, env, "/api/unknown", context)).resolves.toBeNull();
  });
});
