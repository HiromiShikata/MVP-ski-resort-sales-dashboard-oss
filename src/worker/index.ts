import { APP_BASE_PATH, stripAppBasePath } from "../shared/app-path";
import { D1AuthSessionStore } from "../adapter/d1/D1AuthSessionStore";
import { handleApiRequest } from "./api";
import { handleGetAdvanceTickets, handlePostAdvanceTicket } from "./advance-ticket/handler";
import { handleGetAdSiteAccess, handlePostAdSiteAccess } from "./ad-site-access/handler";
import { handleGetFacilities, handlePostFacility } from "./facility/handler";
import { handleGetForecast } from "./forecast/handler";
import { handlePostAiQuestion } from "./ai-question/handler";
import { handleGetSalesRecords, handleGetSalesRegistrationStatus, handlePostSalesRecords } from "./sales-record/handler";
import { handleGetWeather } from "./weather/handler";
import {
  isApiPathReleased,
  readScreenReleaseSettings,
  type ScreenReleaseVariables,
} from "../domain/screen-release/screen-release";
import { handleGetMarketTicketPrice } from "./market-ticket-price/handler";
import { handleGetAreaVisitorForecast } from "./area-visitor-forecast/handler";
import {
  handleGetTicketTierSales,
  handlePostTicketTierSalesCsv,
  handlePostTicketTierSalesRecord,
} from "./ticket-tier-sales/handler";

export interface Env extends ScreenReleaseVariables {
  DB: D1Database;
  ASSETS: Fetcher;
  /** Workers AI binding; absent in tests and when the binding is not configured. */
  AI?: { run(model: string, input: unknown): Promise<unknown> };
  PROTOTYPE_ENABLED?: string;
  SUPER_ADMIN_LOGIN_ID?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (env.PROTOTYPE_ENABLED !== "true") {
      return new Response("Not Found", { status: 404 });
    }
    const url = new URL(request.url);
    const stripped = stripAppBasePath(url.pathname);
    if (stripped.kind === "outside_app") {
      return new Response("Not Found", { status: 404 });
    }
    if (stripped.kind === "missing_trailing_slash") {
      return Response.redirect(`${url.origin}${url.pathname}/`, 308);
    }
    if (stripped.path === "/api/sales-records") {
      if (request.method === "POST") return handlePostSalesRecords(request, env);
      if (request.method === "GET") return handleGetSalesRecords(request, env);
      return new Response("Method Not Allowed", { status: 405 });
    }
    if (stripped.path === "/api/facilities") {
      if (request.method === "POST") return handlePostFacility(request, env);
      if (request.method === "GET") return handleGetFacilities(request, env);
      return new Response("Method Not Allowed", { status: 405 });
    }
    if (stripped.path === "/api/advance-tickets") {
      if (request.method === "POST") return handlePostAdvanceTicket(request, env);
      if (request.method === "GET") return handleGetAdvanceTickets(request, env);
      return new Response("Method Not Allowed", { status: 405 });
    }
    if (stripped.path === "/api/ad-site-access") {
      if (request.method === "POST") return handlePostAdSiteAccess(request, env);
      if (request.method === "GET") return handleGetAdSiteAccess(request, env);
      return new Response("Method Not Allowed", { status: 405 });
    }
    const releaseSettings = readScreenReleaseSettings(env);
    if (!isApiPathReleased(stripped.path, releaseSettings)) {
      return new Response("Not Found", { status: 404 });
    }
    if (stripped.path === "/api/sales-registration-status") {
      if (request.method === "GET") return handleGetSalesRegistrationStatus(request, env);
      return new Response("Method Not Allowed", { status: 405 });
    }
    if (stripped.path === "/api/ticket-tier-sales/csv" && request.method === "POST") return handlePostTicketTierSalesCsv(request, env);
    if (stripped.path === "/api/ticket-tier-sales") {
      if (request.method === "POST") {
        return handlePostTicketTierSalesRecord(request, env);
      }
      if (request.method === "GET") {
        return handleGetTicketTierSales(request, env);
      }
      return new Response("Method Not Allowed", { status: 405 });
    }
    if (stripped.path === "/api/market-ticket-price" && request.method === "GET") return handleGetMarketTicketPrice(request, env);
    if (stripped.path === "/api/area-visitor-forecast" && request.method === "GET") return handleGetAreaVisitorForecast(request, env);
    if (stripped.path === "/api/accounts") {
      if (request.method === "POST") return handleApiRequest(request, stripped.path, new D1AuthSessionStore(env.DB, env.SUPER_ADMIN_LOGIN_ID ?? ""), Date.now(), env.DB, env.SUPER_ADMIN_LOGIN_ID ?? "");
      if (request.method === "GET") return handleApiRequest(request, stripped.path, new D1AuthSessionStore(env.DB, env.SUPER_ADMIN_LOGIN_ID ?? ""), Date.now(), env.DB, env.SUPER_ADMIN_LOGIN_ID ?? "");
      return new Response("Method Not Allowed", { status: 405 });
    }
    if (stripped.path === "/api/ai-question") {
      if (request.method === "POST") return handlePostAiQuestion(request, env, Date.now());
      return new Response("Method Not Allowed", { status: 405 });
    }
    if (stripped.path === "/api/forecast" && request.method === "GET") {
      return handleGetForecast(request, env);
    }
    if (stripped.path === "/api/weather" && request.method === "GET") {
      return handleGetWeather(request, env);
    }
    if (stripped.path.startsWith("/api/")) {
      return handleApiRequest(request, stripped.path, new D1AuthSessionStore(env.DB, env.SUPER_ADMIN_LOGIN_ID ?? ""), Date.now(), env.DB, env.SUPER_ADMIN_LOGIN_ID ?? "", releaseSettings);
    }
    const assetUrl = new URL(request.url);
    const pathSegment = stripped.path.split("/").at(-1) ?? "";
    const isAssetFile = pathSegment.includes(".");
    const assetPath =
      stripped.path === "/"
        ? "/index.html"
        : stripped.path.endsWith("/")
          ? `${stripped.path}index.html`
          : isAssetFile
            ? stripped.path
            : "/index.html";
    assetUrl.pathname = `${APP_BASE_PATH}${assetPath}`;
    return env.ASSETS.fetch(new Request(assetUrl, request));
  },
} satisfies ExportedHandler<Env>;

