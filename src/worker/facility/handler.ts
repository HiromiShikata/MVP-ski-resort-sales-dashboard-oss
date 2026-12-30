import { D1FacilityRepository } from "../../adapter/d1/D1FacilityRepository";
import { registerFacility, validateFacilityInput, type Facility } from "../../domain/facility/facility";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import { authorizationErrorResponse, authorizeRequest } from "../session/authorize";
import { findVisibleFacilities } from "../session/find-visible-facilities";

/** Lists the facilities the session user may see: every facility for roles that see all, otherwise the assigned ones. */
export async function handleGetFacilities(request: Request, env: Env): Promise<Response> {
  const authorization = await authorizeRequest(request, env.DB, Date.now(), { area: "daily-sales-weather", operation: "read" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (authorization.kind !== "permitted") return authorizationErrorResponse(authorization);
  const visible = await findVisibleFacilities(env.DB, authorization.user);
  return jsonResponse({ facilities: visible.map(toFacilityResponse) }, 200);
}

export async function handlePostFacility(request: Request, env: Env): Promise<Response> {
  const nowMs = Date.now();
  const authorization = await authorizeRequest(request, env.DB, nowMs, { area: "facility-registration", operation: "write" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (authorization.kind !== "permitted") return authorizationErrorResponse(authorization);
  const body: unknown = await request.json().catch(() => null);
  const validation = validateFacilityInput(body);
  if (validation.kind === "invalid") return invalid(validation.errors);
  const requestedTenantId = typeof body === "object" && body !== null && typeof (body as { tenantId?: unknown }).tenantId === "string" ? (body as { tenantId: string }).tenantId : null;
  const tenantId = authorization.user.role.kind === "super_admin" ? requestedTenantId ?? authorization.user.tenantId : authorization.user.tenantId;
  const facility = await registerFacility(
    new D1FacilityRepository(env.DB),
    { ...validation.input, tenantId },
    () => crypto.randomUUID(),
    new Date(nowMs).toISOString(),
  );
  return jsonResponse({ facility: toFacilityResponse(facility) }, 201);
}

function toFacilityResponse(facility: Facility) {
  return {
    id: facility.id,
    name: facility.name,
    facilityType: facility.facilityType,
    jmaAreaCode: facility.jmaAreaCode,
    createdAtIso: facility.createdAtIso,
  };
}

function invalid(messages: string[]): Response {
  return jsonResponse({ error: "invalid_request", messages }, 400);
}
