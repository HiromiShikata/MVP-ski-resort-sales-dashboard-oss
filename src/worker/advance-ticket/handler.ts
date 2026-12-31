import { D1AdvanceTicketRecordRepository } from "../../adapter/d1/D1AdvanceTicketRecordRepository";
import { D1AiExplanationCacheRepository } from "../../adapter/d1/D1AiExplanationCacheRepository";
import { D1FacilityRepository } from "../../adapter/d1/D1FacilityRepository";
import { registerAdvanceTicket, validateAdvanceTicketInput, type AdvanceTicketRecord } from "../../domain/advance-ticket/advance-ticket";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import { authorizationErrorResponse, authorizeRequest } from "../session/authorize";
import { canAccessFacility } from "../session/facility-access";

export async function handlePostAdvanceTicket(request: Request, env: Env): Promise<Response> {
  const nowMs = Date.now();
  const authorization = await authorizeRequest(request, env.DB, nowMs, { area: "advance-ticket-input", operation: "write" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (authorization.kind !== "permitted") return authorizationErrorResponse(authorization);
  const body: unknown = await request.json().catch(() => null);
  const validation = validateAdvanceTicketInput(body);
  if (validation.kind === "invalid") return jsonResponse({ error: "invalid_request", messages: validation.errors }, 400);
  if (!(await canAccessFacility(env.DB, authorization.user, validation.input.facilityId))) {
    return authorizationErrorResponse({ kind: "forbidden" });
  }
  const outcome = await registerAdvanceTicket(
    new D1AdvanceTicketRecordRepository(env.DB),
    new D1FacilityRepository(env.DB),
    validation.input,
    () => crypto.randomUUID(),
    new Date(nowMs).toISOString(),
  );
  if (outcome.kind === "unregistered_facility") {
    return jsonResponse({ error: "unregistered_facility", messages: ["登録されていない施設です"] }, 400);
  }
  await new D1AiExplanationCacheRepository(env.DB).deleteByFacility(validation.input.facilityId);
  return jsonResponse({ record: toResponse(outcome.record) }, 201);
}

export async function handleGetAdvanceTickets(request: Request, env: Env): Promise<Response> {
  const authorization = await authorizeRequest(request, env.DB, Date.now(), { area: "advance-ticket-lead-time", operation: "read" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  const inputAuthorization = authorization.kind === "permitted" ? authorization : await authorizeRequest(request, env.DB, Date.now(), { area: "advance-ticket-input", operation: "read" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (inputAuthorization.kind !== "permitted") return authorizationErrorResponse(inputAuthorization);
  const facilityId = new URL(request.url).searchParams.get("facilityId");
  if (facilityId === null || facilityId === "") return jsonResponse({ error: "invalid_request", messages: ["施設を指定してください"] }, 400);
  if (!(await canAccessFacility(env.DB, inputAuthorization.user, facilityId))) return authorizationErrorResponse({ kind: "forbidden" });
  const records = await new D1AdvanceTicketRecordRepository(env.DB).findByFacilityId(facilityId);
  return jsonResponse({ records: records.map(toResponse) }, 200);
}

function toResponse(record: AdvanceTicketRecord) {
  return {
    id: record.id,
    facilityId: record.facilityId,
    purchaseDate: record.purchaseDate,
    usageDate: record.usageDate,
    ticketType: record.ticketType,
    ticketCount: record.ticketCount,
    amountYen: record.amountYen,
    createdAtIso: record.createdAtIso,
  };
}
