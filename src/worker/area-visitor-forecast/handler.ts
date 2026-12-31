import data from "../public-data/area-visitor-forecast.json";
import { parseAreaVisitorForecast } from "../../domain/area-visitor-forecast/area-visitor-forecast";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import {
  authorizationErrorResponse,
  authorizeRequest,
} from "../session/authorize";

export async function handleGetAreaVisitorForecast(
  request: Request,
  env: Env,
): Promise<Response> {
  const authorization = await authorizeRequest(
    request,
    env.DB,
    Date.now(),
    { area: "area-visitor-forecast", operation: "read" },
    env.SUPER_ADMIN_LOGIN_ID ?? "",
  );
  if (authorization.kind !== "permitted") {
    return authorizationErrorResponse(authorization);
  }
  const parsed = parseAreaVisitorForecast(data);
  return parsed.ok
    ? jsonResponse(parsed.value, 200)
    : jsonResponse({ error: "invalid_public_data" }, 500);
}
