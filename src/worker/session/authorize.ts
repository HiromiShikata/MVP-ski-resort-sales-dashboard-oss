import type { AuthUser } from "../../domain/auth/login";
import { isPermitted, type Area, type Operation } from "../../domain/auth/permission";
import { jsonResponse } from "../http/json-response";
import { findAuthenticatedUser } from "./find-authenticated-user";

export type PermissionRequirement = { area: Area; operation: Operation };
export type Authorization = { kind: "permitted"; user: AuthUser } | { kind: "unauthenticated" } | { kind: "forbidden" };

export async function authorizeRequest(request: Request, database: D1Database, nowMs: number, requirement: PermissionRequirement, superAdminLoginId = ""): Promise<Authorization> {
  const user = await findAuthenticatedUser(request, database, nowMs, superAdminLoginId);
  if (user === null) return { kind: "unauthenticated" };
  return isPermitted(user.role, requirement.area, requirement.operation) ? { kind: "permitted", user } : { kind: "forbidden" };
}

export function authorizationErrorResponse(authorization: Exclude<Authorization, { kind: "permitted" }>): Response {
  return authorization.kind === "unauthenticated" ? jsonResponse({ error: "unauthenticated", messages: ["ログインしてください"] }, 401) : jsonResponse({ error: "forbidden", messages: ["この操作を行う権限がありません"] }, 403);
}
