import { D1RequestAttemptStore } from "../../adapter/d1/D1RequestAttemptStore";
import type { Env } from "../index";
import { saasErrorResponse } from "../http/saas-error-response";

export const REQUEST_ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
export const REQUEST_ATTEMPT_LIMIT = 10;

export async function checkRequestAttemptLimit(request: Request, env: Env, path: string, nowMs: number): Promise<Response | null> {
  const ipAddress = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const body = (await request.clone().json().catch(() => ({}))) as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.toLowerCase() : undefined;
  const target = email ?? String(body.loginId ?? "");
  const windowStartIso = new Date(Math.floor(nowMs / REQUEST_ATTEMPT_WINDOW_MS) * REQUEST_ATTEMPT_WINDOW_MS).toISOString();
  const count = await new D1RequestAttemptStore(env.DB).increment(`${path}|${ipAddress}|${target}`, windowStartIso);
  if (count <= REQUEST_ATTEMPT_LIMIT) return null;
  return saasErrorResponse("too_many_requests", ["リクエストが多すぎます。しばらくしてからもう一度お試しください"], 429);
}
