import data from "../public-data/market-ticket-price.json";
import { parseMarketTicketPrice } from "../../domain/market-ticket-price/market-ticket-price";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import {
  authorizationErrorResponse,
  authorizeRequest,
} from "../session/authorize";

export async function handleGetMarketTicketPrice(
  request: Request,
  env: Env,
): Promise<Response> {
  const authorization = await authorizeRequest(
    request,
    env.DB,
    Date.now(),
    { area: "season-pass-sales-plan", operation: "read" },
    env.SUPER_ADMIN_LOGIN_ID ?? "",
  );
  if (authorization.kind !== "permitted") {
    return authorizationErrorResponse(authorization);
  }
  const parsed = parseMarketTicketPrice(data);
  return parsed.ok
    ? jsonResponse(parsed.value, 200)
    : jsonResponse({ error: "invalid_public_data" }, 500);
}
