import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signUp: vi.fn<() => Response | null>(() => null), subscription: vi.fn<() => Response | null>(() => null), passwordReset: vi.fn<() => Response | null>(() => null),
  twoFactor: vi.fn<() => Response | null>(() => null), oidc: vi.fn<() => Response | null>(() => null), audit: vi.fn<() => Response | null>(() => null), tenantData: vi.fn<() => Response | null>(() => null),
  subscriptionAccess: vi.fn<() => Response | null>(() => null), planLimit: vi.fn<() => Response | null>(() => null), recordAudit: vi.fn(async () => undefined),
  reportError: vi.fn(async () => undefined), deletion: vi.fn(async () => undefined), notice: vi.fn(async () => undefined),
  route: vi.fn(async () => new Response("route", { status: 200 })),
  attemptLimit: vi.fn<() => Response | null>(() => null),
}));

vi.mock("./sign-up/handler", () => ({ handleSignUp: mocks.signUp }));
vi.mock("./subscription/handler", () => ({ handleSubscription: mocks.subscription }));
vi.mock("./password-reset/handler", () => ({ handlePasswordReset: mocks.passwordReset }));
vi.mock("./two-factor/handler", () => ({ handleTwoFactor: mocks.twoFactor }));
vi.mock("./oidc/handler", () => ({ handleOidc: mocks.oidc }));
vi.mock("./audit-log/handler", () => ({ handleAuditLog: mocks.audit }));
vi.mock("./tenant-data/handler", () => ({ handleTenantData: mocks.tenantData }));
vi.mock("./subscription/access-gate", () => ({ checkSubscriptionAccess: mocks.subscriptionAccess }));
vi.mock("./plan/limit-gate", () => ({ checkPlanLimit: mocks.planLimit }));
vi.mock("./audit-log/recorder", () => ({ recordAuditLog: mocks.recordAudit }));
vi.mock("./request-attempt/limit", () => ({ checkRequestAttemptLimit: mocks.attemptLimit }));
vi.mock("./operator-error/reporter", () => ({ reportOperatorError: mocks.reportError }));
vi.mock("./tenant-data/daily-deletion", () => ({ runDailyDeletion: mocks.deletion }));
vi.mock("./operator-error/daily-notice", () => ({ sendDailyOperatorNotice: mocks.notice }));
vi.mock("./facility/handler", () => ({ handleGetFacilities: mocks.route, handlePostFacility: mocks.route }));

import worker, { type Env } from "./index";
import { validSaasEnvironment } from "../shared/saas-environment-double";
import { APP_BASE_PATH } from "../shared/app-path";

const context = { waitUntil: vi.fn(), passThroughOnException: vi.fn() } as unknown as ExecutionContext;
const env = { ...validSaasEnvironment, DB: {}, ASSETS: { fetch: vi.fn() }, PROTOTYPE_ENABLED: "true" } as unknown as Env;
const fetchWorker = worker.fetch as unknown as (request: Request, env: Env, context: ExecutionContext) => Promise<Response>;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.route.mockResolvedValue(new Response("route", { status: 200 }));
  for (const mock of [mocks.signUp, mocks.subscription, mocks.passwordReset, mocks.twoFactor, mocks.oidc, mocks.audit, mocks.tenantData, mocks.subscriptionAccess, mocks.planLimit]) mock.mockReturnValue(null);
});

describe("SaaS worker routing", () => {
  it("fails clearly when SaaS is enabled without a plan value", async () => {
    const incompleteEnv = { ...env, PLAN_USER_LIMIT: undefined } as Env;
    await expect(fetchWorker(new Request("https://saas.example.test/"), incompleteEnv, context)).rejects.toThrow(/missing PLAN_USER_LIMIT/);
  });

  it("consults all handlers in order and short-circuits on the first response", async () => {
    const response = new Response("handled", { status: 201 });
    mocks.passwordReset.mockReturnValue(response);
    const request = new Request("https://example.test/api/password-reset", { method: "POST" });
    await expect(fetchWorker(request, env, context)).resolves.toBe(response);
    expect(mocks.signUp.mock.invocationCallOrder[0]).toBeLessThan(mocks.subscription.mock.invocationCallOrder[0]);
    expect(mocks.subscription.mock.invocationCallOrder[0]).toBeLessThan(mocks.passwordReset.mock.invocationCallOrder[0]);
    expect(mocks.oidc).not.toHaveBeenCalled();
    expect(mocks.passwordReset).toHaveBeenCalledWith(request, env, "/api/password-reset", context);
  });

  it("consults two-factor before the existing login route", async () => {
    mocks.twoFactor.mockReturnValue(new Response("2fa", { status: 200 }));
    const request = new Request("https://example.test/api/auth/login", { method: "POST" });
    await fetchWorker(request, env, context);
    expect(mocks.twoFactor).toHaveBeenCalledWith(request, env, "/api/auth/login", context);
    expect(mocks.route).not.toHaveBeenCalled();
  });

  it("runs access gates before a business route and returns a gate response", async () => {
    mocks.subscriptionAccess.mockReturnValue(new Response("inactive", { status: 402 }));
    const request = new Request("https://example.test/api/facilities");
    const response = await fetchWorker(request, env, context);
    expect(response.status).toBe(402);
    expect(mocks.planLimit).not.toHaveBeenCalled();
    expect(mocks.route).not.toHaveBeenCalled();
  });

  it("records API responses but not assets", async () => {
    const apiRequest = new Request("https://example.test/api/facilities");
    await fetchWorker(apiRequest, env, context);
    expect(mocks.recordAudit).toHaveBeenCalledWith(apiRequest, env, "/api/facilities", 200, context);
    mocks.recordAudit.mockClear();
    (env.ASSETS.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(new Response("asset"));
    await fetchWorker(new Request("https://example.test/assets/app.js"), env, context);
    expect(mocks.recordAudit).not.toHaveBeenCalled();
  });

  it("reports a caught route error and returns the fixed JSON error", async () => {
    const error = new Error("route failed");
    mocks.route.mockRejectedValue(error);
    const response = await fetchWorker(new Request("https://example.test/api/facilities"), env, context);
    expect(mocks.reportError).toHaveBeenCalledWith(error, expect.any(Request), env, context);
    expect(response.status).toBe(500);
    expect(response.headers.get("Content-Type")).toBe("application/json");
    expect(await response.text()).toBe('{"error":"internal_error","messages":["内部エラーが発生しました"]}');
  });

  it("propagates an existing route exception when SaaS is disabled", async () => {
    const error = new Error("prototype route failed");
    mocks.route.mockRejectedValue(error);
    const disabledEnv = { ...env, SAAS_ENABLED: "false" } as Env;
    await expect(fetchWorker(new Request(`https://example.test${APP_BASE_PATH}/api/facilities`), disabledEnv, context)).rejects.toBe(error);
    expect(mocks.reportError).not.toHaveBeenCalled();
  });

  it("runs daily deletion and operator notice in waitUntil when enabled", async () => {
    const controller = { scheduledTime: 12345 } as ScheduledController;
    await worker.scheduled?.(controller, env, context);
    expect(mocks.deletion).toHaveBeenCalledWith(env, 12345);
    expect(mocks.notice).toHaveBeenCalledWith(env, 12345);
    expect(context.waitUntil).toHaveBeenCalledOnce();
  });

  it("applies the pre-login attempt limit to login and returns its response before the route", async () => {
    const limited = new Response("limited", { status: 429 });
    mocks.attemptLimit.mockResolvedValueOnce(limited);
    const request = new Request("https://example.test/api/auth/login", { method: "POST" });
    const response = await fetchWorker(request, env, context);
    expect(mocks.attemptLimit).toHaveBeenCalledWith(expect.any(Request), env, "/api/auth/login", expect.any(Number));
    expect(response).toBe(limited);
    expect(mocks.route).not.toHaveBeenCalled();
  });

  it("does not apply the pre-login attempt limit to other routes or methods", async () => {
    await fetchWorker(new Request("https://example.test/api/auth/session"), env, context);
    await fetchWorker(new Request("https://example.test/api/auth/login"), env, context);
    expect(mocks.attemptLimit).not.toHaveBeenCalled();
  });

  it("does not run SaaS handlers or scheduled jobs when disabled", async () => {
    const disabledEnv = { ...env, SAAS_ENABLED: "false" } as Env;
    await expect(fetchWorker(new Request("https://example.test/api/facilities"), disabledEnv, context)).resolves.toBeDefined();
    expect(mocks.signUp).not.toHaveBeenCalled();
    await worker.scheduled?.({ scheduledTime: 12345 } as ScheduledController, disabledEnv, context);
    expect(mocks.deletion).not.toHaveBeenCalled();
    expect(mocks.notice).not.toHaveBeenCalled();
  });
});
