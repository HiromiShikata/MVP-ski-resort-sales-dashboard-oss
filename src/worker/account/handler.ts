import { D1AccountRepository } from "../../adapter/d1/D1AccountRepository";
import { D1FacilityRepository } from "../../adapter/d1/D1FacilityRepository";
import { issueAccount, validateAccountIssuanceInput, type IssuedAccount } from "../../domain/account/account-issuance";
import { generateInitialPassword } from "../../domain/account/initial-password";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import { authorizationErrorResponse, authorizeRequest } from "../session/authorize";
import { canAccessFacility } from "../session/facility-access";

/** The issuer may create only the roles in issuableRolesFor, and only for facilities it can access. */
export async function handlePostAccount(request: Request, env: Env): Promise<Response> {
  const nowMs = Date.now();
  const authorization = await authorizeRequest(request, env.DB, nowMs, { area: "account-issuance", operation: "write" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (authorization.kind !== "permitted") return authorizationErrorResponse(authorization);
  const body: unknown = await request.json().catch(() => null);
  const validation = validateAccountIssuanceInput(body);
  if (validation.kind === "invalid") return jsonResponse({ error: "invalid_request", messages: validation.errors }, 400);
  for (const facilityId of validation.input.facilityIds) {
    if (!(await canAccessFacility(env.DB, authorization.user, facilityId))) return authorizationErrorResponse({ kind: "forbidden" });
  }
  const outcome = await issueAccount(new D1AccountRepository(env.DB), new D1FacilityRepository(env.DB), validation.input, {
    createId: () => crypto.randomUUID(),
    createInitialPassword: () => generateInitialPassword((length) => crypto.getRandomValues(new Uint8Array(length))),
    nowIso: new Date(nowMs).toISOString(),
  });
  if (outcome.kind === "login_id_taken") {
    return jsonResponse({ error: "login_id_taken", messages: ["このログイン ID は使われています"] }, 409);
  }
  if (outcome.kind === "unregistered_facility") {
    return jsonResponse({ error: "unregistered_facility", messages: ["登録されていない施設が含まれています"] }, 400);
  }
  const response = jsonResponse({ account: toResponse(outcome.account), initialPassword: outcome.initialPassword }, 201);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function toResponse(account: IssuedAccount) {
  return {
    id: account.id,
    loginId: account.loginId,
    displayName: account.displayName,
    roleId: account.roleId,
    facilityIds: account.facilityIds,
    createdAt: account.createdAtIso,
  };
}
