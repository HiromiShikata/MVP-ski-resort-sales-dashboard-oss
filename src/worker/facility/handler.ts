import { D1FacilityRepository } from "../../adapter/d1/D1FacilityRepository";
import { D1UserFacilityAssignmentRepository } from "../../adapter/d1/D1UserFacilityAssignmentRepository";
import { canViewAllFacilities } from "../../domain/auth/permission";
import { registerFacility, validateFacilityInput, type Facility } from "../../domain/facility/facility";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import { authorizationErrorResponse, authorizeRequest } from "../session/authorize";

/** Lists the facilities the session user may see: every facility for roles that see all, otherwise the assigned ones. */
export async function handleGetFacilities(request: Request, env: Env): Promise<Response> {
  const authorization = await authorizeRequest(request, env.DB, Date.now(), { area: "daily-sales-weather", operation: "read" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (authorization.kind !== "permitted") return authorizationErrorResponse(authorization);
  const facilities = await new D1FacilityRepository(env.DB).findAll();
  const tenantFacilities = authorization.user.role.kind === "super_admin" ? facilities : facilities.filter((facility) => facility.tenantId === authorization.user.tenantId);
  const visible = canViewAllFacilities(authorization.user.role)
    ? tenantFacilities
    : await visibleAssignedFacilities(env, authorization.user.id, tenantFacilities);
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

async function visibleAssignedFacilities(env: Env, userId: string, facilities: Facility[]): Promise<Facility[]> {
  const assignedIds = new Set(await new D1UserFacilityAssignmentRepository(env.DB).findAssignedFacilityIds(userId));
  return facilities.filter((facility) => assignedIds.has(facility.id));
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
