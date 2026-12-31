import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Facility } from "../../domain/facility/facility";
import type { Role } from "../../domain/auth/permission";
import type { TicketTierSalesRecord } from "../../domain/ticket-tier-sales-record/ticket-tier-sales-record";
const ticketTierSalesLimits = { seasonCharacters: 10, tierNameCharacters: 100, saleDateCharacters: 10, perksCharacters: 500, csvDataRows: 5000, requestBodyBytes: 2 * 1024 * 1024 } as const;
import type { Env } from "../index";
import { handleGetTicketTierSales, handlePostTicketTierSalesCsv, handlePostTicketTierSalesRecord } from "./handler";

const state = vi.hoisted(() => ({
  authenticated: true,
  role: { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] } as Role,
  records: [] as TicketTierSalesRecord[],
  assignedFacilityIds: ["facility-a"],
}));

vi.mock("../session/find-authenticated-user", () => ({
  findAuthenticatedUser: vi.fn(() => state.authenticated ? Promise.resolve({ id: "user-1", loginId: "demo", displayName: "デモ", tenantId: "tenant-1", tenantName: "テナント", role: state.role }) : Promise.resolve(null)),
}));
vi.mock("../../adapter/d1/D1UserFacilityAssignmentRepository", () => ({ D1UserFacilityAssignmentRepository: class { async findAssignedFacilityIds() { return state.assignedFacilityIds; } } }));
vi.mock("../../adapter/d1/D1FacilityRepository", () => ({
  D1FacilityRepository: class {
    async findById(facilityId: string): Promise<Facility | null> { return facilityId === "facility-a" ? { id: facilityId, tenantId: "tenant-1", name: "hidden", facilityType: "ski_resort", jmaAreaCode: "140000", createdAtIso: "2026-12-01T00:00:00.000Z" } : null; }
    async findExistingIds(facilityIds: string[]): Promise<string[]> { return facilityIds.filter((facilityId) => facilityId === "facility-a"); }
  },
}));
vi.mock("../../adapter/d1/D1TicketTierSalesRecordRepository", () => ({
  D1TicketTierSalesRecordRepository: class {
    async findByFacilityId(facilityId: string) { return state.records.filter((record) => record.facilityId === facilityId); }
    async upsertAll(records: TicketTierSalesRecord[]) { state.records = [...state.records.filter((old) => !records.some((next) => next.facilityId === old.facilityId && next.ticketType === old.ticketType && next.season === old.season && next.tierName === old.tierName && next.saleDate === old.saleDate)), ...records]; }
  },
}));

function env(): Env {
  const DB = { prepare: () => ({ bind: (facilityId: string) => ({ first: async () => facilityId === "facility-a" ? { tenant_id: "tenant-1" } : null }) }) } as unknown as D1Database;
  return { DB, ASSETS: {} as Fetcher };
}
function request(method: string, url: string, body?: unknown, extraHeaders: Record<string, string> = {}): Request {
  return new Request(`https://example.test${url}`, { method, headers: { "Content-Type": "application/json", Cookie: "sid=session", ...extraHeaders }, body: body === undefined ? undefined : JSON.stringify(body) });
}
const validRecord = { ticketType: "season_pass", season: "2025-26", tierName: "早割", saleDate: "2025-10-01", priceYen: 10000, perks: "リフト券付き", ticketCount: 2, quantityLimit: 10 };

beforeEach(() => {
  state.authenticated = true;
  state.role = { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] };
  state.records = [];
  state.assignedFacilityIds = ["facility-a"];
});

describe("ticket tier sales handlers", () => {
  it("returns 401 without a session and 403 without the area", async () => {
    state.authenticated = false;
    expect((await handleGetTicketTierSales(request("GET", "/api/ticket-tier-sales?facilityId=facility-a"), env())).status).toBe(401);
    state.authenticated = true;
    state.role = { id: "viewer", name: "閲覧", kind: "custom", facilityScope: "assigned", permissions: [] };
    expect((await handleGetTicketTierSales(request("GET", "/api/ticket-tier-sales?facilityId=facility-a"), env())).status).toBe(403);
  });

  it("returns 400 for a missing facility and 403 for an inaccessible facility", async () => {
    expect((await handleGetTicketTierSales(request("GET", "/api/ticket-tier-sales"), env())).status).toBe(400);
    state.role = { id: "staff", name: "担当", kind: "custom", facilityScope: "assigned", permissions: [{ area: "season-pass-sales-plan", operation: "read" }] };
    expect((await handleGetTicketTierSales(request("GET", "/api/ticket-tier-sales?facilityId=facility-b"), env())).status).toBe(403);
  });

  it("returns 400 for an invalid body and 201 for an upserted record", async () => {
    expect((await handlePostTicketTierSalesRecord(request("POST", "/api/ticket-tier-sales", { facilityId: "facility-a", record: { ...validRecord, priceYen: 0 } }), env())).status).toBe(400);
    const response = await handlePostTicketTierSalesRecord(request("POST", "/api/ticket-tier-sales", { facilityId: "facility-a", record: validRecord }), env());
    expect(response.status).toBe(201);
    expect(state.records).toEqual([expect.objectContaining({ facilityId: "facility-a", tierName: "早割", ticketCount: 2 })]);
  });

  it("checks authentication before reading an oversized POST body", async () => {
    state.authenticated = false;
    const body = { facilityId: "facility-a", record: { ...validRecord, perks: "あ".repeat(ticketTierSalesLimits.requestBodyBytes) } };
    const response = await handlePostTicketTierSalesRecord(request("POST", "/api/ticket-tier-sales", body), env());
    expect(response.status).toBe(401);
    expect(state.records).toEqual([]);
  });

  it.each([
    ["season", "seasonCharacters", "シーズンは10文字以内で入力してください"],
    ["tierName", "tierNameCharacters", "段階は100文字以内で入力してください"],
    ["saleDate", "saleDateCharacters", "販売日は10文字以内で入力してください"],
    ["perks", "perksCharacters", "特典は500文字以内で入力してください"],
  ] as const)("rejects a record over the %s limit without saving", async (field, limitKey, message) => {
    const body = { facilityId: "facility-a", record: { ...validRecord, [field]: "あ".repeat(ticketTierSalesLimits[limitKey] + 1) } };
    const response = await handlePostTicketTierSalesRecord(request("POST", "/api/ticket-tier-sales", body), env());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_request", messages: [message] });
    expect(state.records).toEqual([]);
  });

  it.each([
    ["season", "seasonCharacters"],
    ["tierName", "tierNameCharacters"],
    ["saleDate", "saleDateCharacters"],
    ["perks", "perksCharacters"],
  ] as const)("accepts a record exactly at the %s limit", async (field, limitKey) => {
    const body = { facilityId: "facility-a", record: { ...validRecord, [field]: "あ".repeat(ticketTierSalesLimits[limitKey]) } };
    const response = await handlePostTicketTierSalesRecord(request("POST", "/api/ticket-tier-sales", body), env());
    expect(response.status).toBe(201);
    expect(state.records).toHaveLength(1);
  });

  it.each([
    ["without Content-Length", {}],
    ["with Content-Length", { "Content-Length": String(ticketTierSalesLimits.requestBodyBytes + 1) }],
  ] as const)("rejects an oversized record request %s without saving", async (_name, headers) => {
    const body = { facilityId: "facility-a", record: { ...validRecord, perks: "あ".repeat(ticketTierSalesLimits.requestBodyBytes) } };
    const response = await handlePostTicketTierSalesRecord(request("POST", "/api/ticket-tier-sales", body, headers), env());
    const message = "送信する内容が大きすぎます。2MB以内にしてください";
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: "payload_too_large", messages: [message], errors: [{ line: 1, reason: message }] });
    expect(state.records).toEqual([]);
  });

  it("upserts the same unique key instead of duplicating it", async () => {
    const body = { facilityId: "facility-a", record: validRecord };
    await handlePostTicketTierSalesRecord(request("POST", "/api/ticket-tier-sales", body), env());
    const response = await handlePostTicketTierSalesRecord(request("POST", "/api/ticket-tier-sales", { ...body, record: { ...validRecord, ticketCount: 5 } }), env());
    expect(response.status).toBe(201);
    expect(state.records).toHaveLength(1);
    expect(state.records[0].ticketCount).toBe(5);
  });

  it("rejects an invalid CSV with physical line numbers and saves nothing", async () => {
    const response = await handlePostTicketTierSalesCsv(request("POST", "/api/ticket-tier-sales/csv", { facilityId: "facility-a", csv: "券の種類,シーズン\nシーズン券,2025-26" }), env());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(expect.objectContaining({ errors: expect.arrayContaining([expect.objectContaining({ line: 1 })]) }));
    expect(state.records).toEqual([]);
  });

  it("rejects an overlong CSV field with its physical line and saves nothing", async () => {
    const csv = "券の種類,シーズン,段階,販売日,価格,特典,販売枚数,販売数の上限\nシーズン券,2025-26," + "あ".repeat(ticketTierSalesLimits.tierNameCharacters + 1) + ",2025-10-01,10000,,1,";
    const response = await handlePostTicketTierSalesCsv(request("POST", "/api/ticket-tier-sales/csv", { facilityId: "facility-a", csv }), env());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ errors: [{ line: 2, reason: "段階は100文字以内で入力してください" }] });
    expect(state.records).toEqual([]);
  });

  it("rejects a CSV over the row limit without saving", async () => {
    const header = "券の種類,シーズン,段階,販売日,価格,特典,販売枚数,販売数の上限";
    const row = "シーズン券,2025-26,早割,2025-10-01,10000,,1,";
    const csv = `${header}\n${Array.from({ length: ticketTierSalesLimits.csvDataRows + 1 }, () => row).join("\n")}\n`;
    const response = await handlePostTicketTierSalesCsv(request("POST", "/api/ticket-tier-sales/csv", { facilityId: "facility-a", csv }), env());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ errors: [{ line: 5002, reason: "CSVのデータは5,000行までです" }] });
    expect(state.records).toEqual([]);
  });

  it("rejects an oversized CSV request without saving", async () => {
    const csv = "あ".repeat(ticketTierSalesLimits.requestBodyBytes);
    const response = await handlePostTicketTierSalesCsv(request("POST", "/api/ticket-tier-sales/csv", { facilityId: "facility-a", csv }), env());
    const message = "送信する内容が大きすぎます。2MB以内にしてください";
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: "payload_too_large", messages: [message], errors: [{ line: 1, reason: message }] });
    expect(state.records).toEqual([]);
  });

  it("saves a valid CSV in one 201 response", async () => {
    const csv = "券の種類,シーズン,段階,販売日,価格,特典,販売枚数,販売数の上限\nシーズン券,2025-26,早割,2025-10-01,10000,リフト券付き,2,10";
    const response = await handlePostTicketTierSalesCsv(request("POST", "/api/ticket-tier-sales/csv", { facilityId: "facility-a", csv }), env());
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ savedCount: 1 });
  });

  it("returns facility records only to an authorized reader", async () => {
    state.records = [{ id: "record-1", facilityId: "facility-a", ...validRecord, createdAt: "2025-10-01T00:00:00.000Z" }];
    const response = await handleGetTicketTierSales(request("GET", "/api/ticket-tier-sales?facilityId=facility-a"), env());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ records: [expect.objectContaining({ facilityId: "facility-a", ticketCount: 2 })] });
  });
});
