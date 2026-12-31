import { D1TicketTierSalesRecordRepository } from "../../adapter/d1/D1TicketTierSalesRecordRepository";
import { parseTicketTierSalesCsv } from "../../domain/ticket-tier-sales-record/ticket-tier-sales-csv";
import {
  ticketTierSalesLengthErrors,
  ticketTierSalesLimitMessages,
  ticketTierSalesLimits,
} from "../../domain/ticket-tier-sales-record/ticket-tier-sales-limits";
import type { TicketTierSalesRecord } from "../../domain/ticket-tier-sales-record/ticket-tier-sales-record";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import {
  authorizationErrorResponse,
  authorizeRequest,
} from "../session/authorize";
import { canAccessFacility } from "../session/facility-access";
const invalid = (messages: unknown) =>
  jsonResponse({ error: "invalid_request", messages }, 400);
const payloadTooLarge = () =>
  jsonResponse(
    {
      error: "payload_too_large",
      messages: [ticketTierSalesLimitMessages.requestBody],
      errors: [{ line: 1, reason: ticketTierSalesLimitMessages.requestBody }],
    },
    413,
  );
async function readBoundedBody(request: Request): Promise<string | null> {
  const declaredLength = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(declaredLength) && declaredLength > ticketTierSalesLimits.requestBodyBytes)
    return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > ticketTierSalesLimits.requestBodyBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(body);
}
function parseBody(bodyText: string): unknown {
  try {
    return JSON.parse(bodyText) as unknown;
  } catch {
    return null;
  }
}
async function access(request: Request, env: Env, operation: "read" | "write") {
  return authorizeRequest(
    request,
    env.DB,
    Date.now(),
    { area: "season-pass-sales-plan", operation },
    env.SUPER_ADMIN_LOGIN_ID ?? "",
  );
}
export async function handleGetTicketTierSales(
  request: Request,
  env: Env,
): Promise<Response> {
  const authorization = await access(request, env, "read");
  if (authorization.kind !== "permitted")
    return authorizationErrorResponse(authorization);
  const facilityId = new URL(request.url).searchParams.get("facilityId");
  if (!facilityId) return invalid(["施設を指定してください"]);
  if (!(await canAccessFacility(env.DB, authorization.user, facilityId)))
    return authorizationErrorResponse({ kind: "forbidden" });
  return jsonResponse(
    {
      records: await new D1TicketTierSalesRecordRepository(
        env.DB,
      ).findByFacilityId(facilityId),
    },
    200,
  );
}
function recordInput(
  value: unknown,
): value is Omit<TicketTierSalesRecord, "id" | "createdAt" | "facilityId"> {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    (item.ticketType === "season_pass" ||
      item.ticketType === "advance_ticket") &&
    typeof item.season === "string" &&
    typeof item.tierName === "string" &&
    typeof item.saleDate === "string" &&
    Number.isSafeInteger(item.priceYen) &&
    (item.priceYen as number) >= 1 &&
    typeof item.perks === "string" &&
    Number.isSafeInteger(item.ticketCount) &&
    (item.ticketCount as number) >= 0 &&
    (item.quantityLimit === null ||
      (Number.isSafeInteger(item.quantityLimit) &&
        (item.quantityLimit as number) >= 0))
  );
}
export async function handlePostTicketTierSalesRecord(
  request: Request,
  env: Env,
): Promise<Response> {
  const authorization = await access(request, env, "write");
  if (authorization.kind !== "permitted")
    return authorizationErrorResponse(authorization);
  const bodyText = await readBoundedBody(request);
  if (bodyText === null) return payloadTooLarge();
  const body = parseBody(bodyText);
  if (
    typeof body !== "object" ||
    body === null ||
    typeof (body as Record<string, unknown>).facilityId !== "string" ||
    !recordInput((body as Record<string, unknown>).record)
  )
    return invalid(["入力が正しくありません"]);
  const value = body as {
    facilityId: string;
    record: Omit<TicketTierSalesRecord, "id" | "createdAt" | "facilityId">;
  };
  if (!(await canAccessFacility(env.DB, authorization.user, value.facilityId)))
    return authorizationErrorResponse({ kind: "forbidden" });
  const lengthErrors = ticketTierSalesLengthErrors(value.record);
  if (lengthErrors.length) return invalid(lengthErrors);
  const record: TicketTierSalesRecord = {
    ...value.record,
    facilityId: value.facilityId,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  await new D1TicketTierSalesRecordRepository(env.DB).upsertAll([record]);
  return jsonResponse({ record }, 201);
}
export async function handlePostTicketTierSalesCsv(
  request: Request,
  env: Env,
): Promise<Response> {
  const authorization = await access(request, env, "write");
  if (authorization.kind !== "permitted")
    return authorizationErrorResponse(authorization);
  const bodyText = await readBoundedBody(request);
  if (bodyText === null) return payloadTooLarge();
  const body = parseBody(bodyText);
  if (
    typeof body !== "object" ||
    body === null ||
    typeof (body as Record<string, unknown>).facilityId !== "string" ||
    typeof (body as Record<string, unknown>).csv !== "string"
  )
    return invalid(["入力が正しくありません"]);
  const value = body as { facilityId: string; csv: string };
  if (!(await canAccessFacility(env.DB, authorization.user, value.facilityId)))
    return authorizationErrorResponse({ kind: "forbidden" });
  const parsed = parseTicketTierSalesCsv(value.csv, value.facilityId);
  if (!parsed.ok) return jsonResponse({ errors: parsed.errors }, 400);
  const now = new Date().toISOString();
  const records = parsed.records.map((record) => ({
    ...record,
    id: crypto.randomUUID(),
    createdAt: now,
  }));
  await new D1TicketTierSalesRecordRepository(env.DB).upsertAll(records);
  return jsonResponse({ savedCount: records.length }, 201);
}
