import { D1AiExplanationCacheRepository } from "../../adapter/d1/D1AiExplanationCacheRepository";
import { D1FacilityRepository } from "../../adapter/d1/D1FacilityRepository";
import { D1SalesRecordRepository } from "../../adapter/d1/D1SalesRecordRepository";
import { D1UserFacilityAssignmentRepository } from "../../adapter/d1/D1UserFacilityAssignmentRepository";
import { canViewAllFacilities } from "../../domain/auth/permission";
import { parseSalesCsv } from "../../domain/sales-record/parse-sales-csv";
import {
  registerSalesRecords,
  validateSalesRecordInputs,
  type SalesRecordValidation,
} from "../../domain/sales-record/sales-record";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import { authorizationErrorResponse, authorizeRequest } from "../session/authorize";
import { canAccessFacility } from "../session/facility-access";

const maxBodyBytes = 1024 * 1024;

export async function handlePostSalesRecords(request: Request, env: Env): Promise<Response> {
  const nowMs = Date.now();
  const authorization = await authorizeRequest(request, env.DB, nowMs, { area: "sales-registration", operation: "write" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (authorization.kind !== "permitted") return authorizationErrorResponse(authorization);
  const body = await request.text();
  if (new TextEncoder().encode(body).length > maxBodyBytes) {
    return invalid(["送信できるデータは1MBまでです"]);
  }
  const contentType = (request.headers.get("Content-Type") ?? "").toLowerCase();
  const validation = contentType.startsWith("text/csv") ? validateCsv(body) : validateJson(body);
  if (validation.kind === "invalid") return invalid(validation.errors);
  for (const facilityId of new Set(validation.records.map((record) => record.facilityId))) {
    if (!(await canAccessFacility(env.DB, authorization.user, facilityId))) return authorizationErrorResponse({ kind: "forbidden" });
  }
  const outcome = await registerSalesRecords(
    new D1SalesRecordRepository(env.DB),
    new D1FacilityRepository(env.DB),
    validation.records,
    () => crypto.randomUUID(),
    new Date(nowMs).toISOString(),
  );
  if (outcome.kind === "unregistered_facility") {
    return invalid([`登録されていない施設があります: ${outcome.facilityIds.join(", ")}`]);
  }
  const explanationCache = new D1AiExplanationCacheRepository(env.DB);
  for (const facilityId of new Set(validation.records.map((record) => record.facilityId))) {
    await explanationCache.deleteByFacility(facilityId);
  }
  return jsonResponse({ registeredCount: outcome.records.length }, 201);
}

export async function handleGetSalesRecords(request: Request, env: Env): Promise<Response> {
  const authorization = await authorizeRequest(request, env.DB, Date.now(), { area: "daily-sales-weather", operation: "read" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (authorization.kind !== "permitted") return authorizationErrorResponse(authorization);
  const facilityId = new URL(request.url).searchParams.get("facilityId");
  if (facilityId === null || facilityId === "") return invalid(["施設を指定してください（facilityId）"]);
  if (!(await canAccessFacility(env.DB, authorization.user, facilityId))) return authorizationErrorResponse({ kind: "forbidden" });
  const facility = await new D1FacilityRepository(env.DB).findById(facilityId);
  if (facility === null) return invalid(["指定された施設は存在しません"]);
  const records = await new D1SalesRecordRepository(env.DB).findByFacilityId(facilityId);
  return jsonResponse(
    {
      records: records.map((record) => ({
        date: record.date,
        facilityId: record.facilityId,
        category: record.category,
        salesYen: record.salesYen,
        visitorCount: record.visitorCount,
      })),
    },
    200,
  );
}

export async function handleGetSalesRegistrationStatus(request: Request, env: Env): Promise<Response> {
  const authorization = await authorizeRequest(request, env.DB, Date.now(), { area: "season-pass-sales-plan", operation: "read" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (authorization.kind !== "permitted") return authorizationErrorResponse(authorization);
  const facilityRepository = new D1FacilityRepository(env.DB);
  const visibleFacilities = canViewAllFacilities(authorization.user.role)
    ? (authorization.user.role.kind === "super_admin"
      ? await facilityRepository.findAll()
      : (await facilityRepository.findAll()).filter((facility) => facility.tenantId === authorization.user.tenantId))
    : await visibleAssignedFacilities(env.DB, authorization.user.id, authorization.user.tenantId, facilityRepository);
  const registered = await new D1SalesRecordRepository(env.DB).existsForFacilityIds(visibleFacilities.map((facility) => facility.id));
  return jsonResponse({ registered }, 200);
}

async function visibleAssignedFacilities(database: D1Database, userId: string, tenantId: string | undefined, repository: D1FacilityRepository): Promise<{ id: string }[]> {
  const assignedIds = new Set(await new D1UserFacilityAssignmentRepository(database).findAssignedFacilityIds(userId));
  const facilities = await Promise.all([...assignedIds].map((facilityId) => repository.findById(facilityId)));
  return facilities.filter((facility) => facility !== null && (facility.tenantId === tenantId)).map((facility) => ({ id: facility.id }));
}

function validateCsv(body: string): SalesRecordValidation {
  const parsed = parseSalesCsv(body);
  if (parsed.kind === "invalid") return parsed;
  return validateSalesRecordInputs(parsed.rows, (index) => `${parsed.rows[index].lineNumber}行目`);
}

function validateJson(body: string): SalesRecordValidation {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return { kind: "invalid", errors: ["JSONの形式が正しくありません"] };
  }
  return validateSalesRecordInputs(parsed);
}

function invalid(messages: string[]): Response {
  return jsonResponse({ error: "invalid_request", messages }, 400);
}

