import { D1AdSiteAccessRecordRepository } from "../../adapter/d1/D1AdSiteAccessRecordRepository";
import { D1FacilityRepository } from "../../adapter/d1/D1FacilityRepository";
import { registerAdSiteAccess, validateAdSiteAccessInput, type AdSiteAccessRecord } from "../../domain/ad-site-access/ad-site-access";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import { authorizationErrorResponse, authorizeRequest } from "../session/authorize";
import { canAccessFacility } from "../session/facility-access";

export async function handlePostAdSiteAccess(request: Request, env: Env): Promise<Response> {
  const nowMs = Date.now();
  const authorization = await authorizeRequest(request, env.DB, nowMs, { area: "ad-site-access-input", operation: "write" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (authorization.kind !== "permitted") return authorizationErrorResponse(authorization);
  const body: unknown = await request.json().catch(() => null);
  const validation = validateAdSiteAccessInput(body);
  if (validation.kind === "invalid") return jsonResponse({ error: "invalid_request", messages: validation.errors }, 400);
  if (!(await canAccessFacility(env.DB, authorization.user, validation.input.facilityId))) {
    return authorizationErrorResponse({ kind: "forbidden" });
  }
  const outcome = await registerAdSiteAccess(
    new D1AdSiteAccessRecordRepository(env.DB),
    new D1FacilityRepository(env.DB),
    validation.input,
    () => crypto.randomUUID(),
    new Date(nowMs).toISOString(),
  );
  if (outcome.kind === "unregistered_facility") {
    return jsonResponse({ error: "unregistered_facility", messages: ["登録されていない施設です"] }, 400);
  }
  return jsonResponse({ record: toResponse(outcome.record) }, 200);
}

export async function handleGetAdSiteAccess(request: Request, env: Env): Promise<Response> {
  const authorization = await authorizeRequest(request, env.DB, Date.now(), { area: "ad-site-access", operation: "read" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  const inputAuthorization = authorization.kind === "permitted" ? authorization : await authorizeRequest(request, env.DB, Date.now(), { area: "ad-site-access-input", operation: "read" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (inputAuthorization.kind !== "permitted") return authorizationErrorResponse(inputAuthorization);
  const facilityId = new URL(request.url).searchParams.get("facilityId");
  if (facilityId === null || facilityId === "") return jsonResponse({ error: "invalid_request", messages: ["施設を指定してください"] }, 400);
  if (!(await canAccessFacility(env.DB, inputAuthorization.user, facilityId))) return authorizationErrorResponse({ kind: "forbidden" });
  const records = await new D1AdSiteAccessRecordRepository(env.DB).findByFacilityId(facilityId);
  return jsonResponse({ records: records.map(toResponse) }, 200);
}

function toResponse(record: AdSiteAccessRecord) {
  return {
    id: record.id,
    facilityId: record.facilityId,
    recordDate: record.recordDate,
    channel: record.channel,
    adCostYen: record.adCostYen,
    impressionCount: record.impressionCount,
    clickCount: record.clickCount,
    siteSessionCount: record.siteSessionCount,
    advancePurchaseCount: record.advancePurchaseCount ?? null,
    createdAtIso: record.createdAtIso,
    updatedAtIso: record.updatedAtIso,
  };
}
