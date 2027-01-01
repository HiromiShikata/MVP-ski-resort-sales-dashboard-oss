import { APP_BASE_PATH, stripAppBasePathFor } from "../shared/app-path";
import { D1AuthSessionStore } from "../adapter/d1/D1AuthSessionStore";
import { handleApiRequest } from "./api";
import { handleGetAdvanceTickets, handlePostAdvanceTicket } from "./advance-ticket/handler";
import { handleGetAdSiteAccess, handlePostAdSiteAccess } from "./ad-site-access/handler";
import { handleGetFacilities, handlePostFacility } from "./facility/handler";
import { handleGetForecast } from "./forecast/handler";
import { handlePostAiQuestion } from "./ai-question/handler";
import { handleGetSalesRecords, handlePostSalesRecords } from "./sales-record/handler";
import { handleGetWeather } from "./weather/handler";
import { handleSignUp } from "./sign-up/handler";
import { handleSubscription } from "./subscription/handler";
import { handlePasswordReset } from "./password-reset/handler";
import { handleTwoFactor } from "./two-factor/handler";
import { handleOidc } from "./oidc/handler";
import { handleAuditLog } from "./audit-log/handler";
import { handleTenantData } from "./tenant-data/handler";
import { checkSubscriptionAccess } from "./subscription/access-gate";
import { checkPlanLimit } from "./plan/limit-gate";
import { recordAuditLog } from "./audit-log/recorder";
import { checkRequestAttemptLimit } from "./request-attempt/limit";
import { reportOperatorError } from "./operator-error/reporter";
import { runDailyDeletion } from "./tenant-data/daily-deletion";
import { sendDailyOperatorNotice } from "./operator-error/daily-notice";
import { readSaasConfig } from "../shared/saas-config";

export interface Env {
  DB: D1Database; ASSETS: Fetcher; AI?: { run(model: string, input: unknown): Promise<unknown> };
  PROTOTYPE_ENABLED?: string; SUPER_ADMIN_LOGIN_ID?: string; SAAS_ENABLED?: string; PUBLIC_ORIGIN?: string;
  STRIPE_SECRET_KEY?: string; STRIPE_WEBHOOK_SECRET?: string; STRIPE_PRICE_ID?: string; STRIPE_TAX_RATE_ID?: string; STRIPE_API_ORIGIN?: string;
  SES_REGION?: string; SES_ACCESS_KEY_ID?: string; SES_SECRET_ACCESS_KEY?: string; SES_API_ORIGIN?: string; MAIL_FROM?: string;
  OPERATOR_NOTICE_MAIL_TO?: string; CREDENTIAL_ENCRYPTION_KEY?: string;
  PLAN_PRICE_TAX_INCLUDED_YEN?: string; PLAN_FACILITY_LIMIT?: string; PLAN_USER_LIMIT?: string; PLAN_MONTHLY_AI_QUESTION_LIMIT?: string;
}

const saasHandlers = [handleSignUp, handleSubscription, handlePasswordReset, handleTwoFactor, handleOidc, handleAuditLog, handleTenantData];

async function handleExistingRoute(request: Request, env: Env, path: string): Promise<Response> {
  if (path === "/api/sales-records") {
    if (request.method === "POST") return handlePostSalesRecords(request, env);
    if (request.method === "GET") return handleGetSalesRecords(request, env);
    return new Response("Method Not Allowed", { status: 405 });
  }
  if (path === "/api/facilities") {
    if (request.method === "POST") return handlePostFacility(request, env);
    if (request.method === "GET") return handleGetFacilities(request, env);
    return new Response("Method Not Allowed", { status: 405 });
  }
  if (path === "/api/advance-tickets") {
    if (request.method === "POST") return handlePostAdvanceTicket(request, env);
    if (request.method === "GET") return handleGetAdvanceTickets(request, env);
    return new Response("Method Not Allowed", { status: 405 });
  }
  if (path === "/api/ad-site-access") {
    if (request.method === "POST") return handlePostAdSiteAccess(request, env);
    if (request.method === "GET") return handleGetAdSiteAccess(request, env);
    return new Response("Method Not Allowed", { status: 405 });
  }
  if (path === "/api/accounts") {
    if (request.method === "POST" || request.method === "GET") return handleApiRequest(request, path, new D1AuthSessionStore(env.DB, env.SUPER_ADMIN_LOGIN_ID ?? ""), Date.now(), env.DB, env.SUPER_ADMIN_LOGIN_ID ?? "");
    return new Response("Method Not Allowed", { status: 405 });
  }
  if (path === "/api/ai-question") {
    if (request.method === "POST") return handlePostAiQuestion(request, env, Date.now());
    return new Response("Method Not Allowed", { status: 405 });
  }
  if (path === "/api/forecast" && request.method === "GET") return handleGetForecast(request, env);
  if (path === "/api/weather" && request.method === "GET") return handleGetWeather(request, env);
  if (path.startsWith("/api/")) return handleApiRequest(request, path, new D1AuthSessionStore(env.DB, env.SUPER_ADMIN_LOGIN_ID ?? ""), Date.now(), env.DB, env.SUPER_ADMIN_LOGIN_ID ?? "");
  const assetUrl = new URL(request.url);
  const pathSegment = path.split("/").at(-1) ?? "";
  const assetPath = path === "/" ? "/index.html" : path.endsWith("/") ? `${path}index.html` : pathSegment.includes(".") ? path : "/index.html";
  assetUrl.pathname = `${APP_BASE_PATH}${assetPath}`;
  return env.ASSETS.fetch(new Request(assetUrl, request));
}

async function handleSaasRequest(request: Request, env: Env, path: string, executionContext: ExecutionContext): Promise<Response> {
  if (path === "/api/auth/login" && request.method === "POST") {
    const attemptResponse = await checkRequestAttemptLimit(request, env, path, Date.now());
    if (attemptResponse !== null) return attemptResponse;
  }
  for (const handler of saasHandlers) {
    const response = await handler(request, env, path, executionContext);
    if (response !== null) return response;
  }
  if (path.startsWith("/api/")) {
    const accessResponse = await checkSubscriptionAccess(request, env, path, executionContext);
    if (accessResponse !== null) return accessResponse;
    const limitResponse = await checkPlanLimit(request, env, path, executionContext);
    if (limitResponse !== null) return limitResponse;
  }
  try {
    const response = await handleExistingRoute(request, env, path);
    if (path.startsWith("/api/")) await recordAuditLog(request, env, path, response.status, executionContext);
    return response;
  } catch (error) {
    await reportOperatorError(error, request, env, executionContext);
    return new Response('{"error":"internal_error","messages":["内部エラーが発生しました"]}', { status: 500, headers: { "Content-Type": "application/json" } });
  }
}

const worker = {
  async fetch(request: Request, env: Env, executionContext?: ExecutionContext): Promise<Response> {
    const saas = env.SAAS_ENABLED === "true";
    if (saas) readSaasConfig(env);
    if (!saas && env.PROTOTYPE_ENABLED !== "true") return new Response("Not Found", { status: 404 });
    const url = new URL(request.url);
    const stripped = stripAppBasePathFor(saas ? "" : APP_BASE_PATH, url.pathname);
    if (stripped.kind === "outside_app") return new Response("Not Found", { status: 404 });
    if (stripped.kind === "missing_trailing_slash") return Response.redirect(`${url.origin}${url.pathname}/`, 308);
    if (saas) return handleSaasRequest(request, env, stripped.path, executionContext ?? ({ waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext));
    return handleExistingRoute(request, env, stripped.path);
  },
  async scheduled(controller: ScheduledController, env: Env, executionContext: ExecutionContext): Promise<void> {
    if (env.SAAS_ENABLED !== "true") return;
    readSaasConfig(env);
    executionContext.waitUntil(Promise.all([runDailyDeletion(env, controller.scheduledTime), sendDailyOperatorNotice(env, controller.scheduledTime)]).then(() => undefined));
  },
};

export default worker satisfies ExportedHandler<Env>;
