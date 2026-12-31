import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Facility } from "../../domain/facility/facility";
import type { SalesRecord, SalesRecordRepository, UpsertSalesRecordsOutcome } from "../../domain/sales-record/sales-record";
import type { Env } from "../index";
import type { Role } from "../../domain/auth/permission";
import { handleGetSalesRecords, handleGetSalesRegistrationStatus, handlePostSalesRecords } from "./handler";

const state = vi.hoisted(() => ({
  authenticated: true,
  role: { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] } as Role,
  records: [] as SalesRecord[],
  facilityIds: ["facility-a", "facility-b"],
  assignedFacilityIds: ["facility-a"] as string[],
  invalidatedFacilityIds: [] as string[],
  status: false,
  statusFacilityIds: [] as string[],
}));

vi.mock("../session/find-authenticated-user", () => ({
  findAuthenticatedUser: vi.fn(() => state.authenticated ? Promise.resolve({ id: "user-1", loginId: "demo", displayName: "デモ", tenantId: "tenant-1", tenantName: "テナント", role: state.role }) : Promise.resolve(null)),
}));

vi.mock("../../adapter/d1/D1PermissionGrantRepository", () => ({
  D1PermissionGrantRepository: class {
    async findAll() {
      return [];
    }
  },
}));

vi.mock("../../adapter/d1/D1UserFacilityAssignmentRepository", () => ({
  D1UserFacilityAssignmentRepository: class {
    async findAssignedFacilityIds() {
      return state.assignedFacilityIds;
    }
  },
}));

vi.mock("../../adapter/d1/D1FacilityRepository", () => ({
  D1FacilityRepository: class {
    async findAll(): Promise<Facility[]> {
      return state.facilityIds.map((facilityId) => ({ id: facilityId, tenantId: "tenant-1", name: facilityId, facilityType: "ski_resort", jmaAreaCode: "140000", createdAtIso: "2026-12-01T00:00:00.000Z" }));
    }

    async findById(facilityId: string): Promise<Facility | null> {
      return state.facilityIds.includes(facilityId) ? { id: facilityId, tenantId: "tenant-1", name: facilityId, facilityType: "ski_resort", jmaAreaCode: "140000", createdAtIso: "2026-12-01T00:00:00.000Z" } : null;
    }

    async findExistingIds(facilityIds: string[]): Promise<string[]> {
      return facilityIds.filter((facilityId) => state.facilityIds.includes(facilityId));
    }
  },
}));

vi.mock("../../adapter/d1/D1AiExplanationCacheRepository", () => ({
  D1AiExplanationCacheRepository: class {
    async deleteByFacility(facilityId: string) {
      state.invalidatedFacilityIds.push(facilityId);
    }
  },
}));

vi.mock("../../adapter/d1/D1SalesRecordRepository", () => ({
  D1SalesRecordRepository: class implements SalesRecordRepository {
    async upsertAll(records: SalesRecord[]): Promise<UpsertSalesRecordsOutcome> {
      state.records = [...state.records.filter((existing) => !records.some((record) => record.facilityId === existing.facilityId && record.date === existing.date && record.category === existing.category)), ...records];
      return { kind: "saved" };
    }

    async findByFacilityId(facilityId: string): Promise<SalesRecord[]> {
      return state.records.filter((record) => record.facilityId === facilityId);
    }

    async existsForFacilityIds(facilityIds: string[]): Promise<boolean> {
      state.statusFacilityIds = [...facilityIds];
      return state.status;
    }
  },
}));

function env(): Env {
  const DB = { prepare: () => ({ bind: (facilityId: string) => ({ first: async () => state.facilityIds.includes(facilityId) ? { tenant_id: "tenant-1" } : null }) }) } as unknown as D1Database;
  return { DB, ASSETS: {} as Fetcher };
}

function request(method: string, body?: string, query = ""): Request {
  return new Request(`https://example.test/api/sales-record${query}`, {
    method,
    headers: { "Content-Type": "text/csv", Cookie: "sid=session" },
    body,
  });
}

describe("sales record handlers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    state.authenticated = true;
    state.role = { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] };
    state.records = [];
    state.assignedFacilityIds = ["facility-a"];
    state.status = false;
    state.statusFacilityIds = [];
    vi.stubGlobal("crypto", { randomUUID: () => "generated-id" });
  });

  it("returns 401 with the handler error body when POST has no session", async () => {
    state.authenticated = false;

    const response = await handlePostSalesRecords(request("POST", "invalid"), env());

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthenticated", messages: ["ログインしてください"] });
  });

  it("returns 403 and stores nothing when the session role cannot register sales", async () => {
    state.role = { id: "viewer", name: "閲覧", kind: "custom", facilityScope: "assigned", permissions: [] };

    const response = await handlePostSalesRecords(
      request("POST", "date,facility,category,sales_yen,visitors\n2026-12-18,facility-a,lift_ticket,100000,20"),
      env(),
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "forbidden", messages: ["この操作を行う権限がありません"] });
    expect(state.records).toEqual([]);
  });

  it("clears the cached AI explanation of each facility whose sales records were registered", async () => {
    state.invalidatedFacilityIds = [];

    const response = await handlePostSalesRecords(
      request("POST", "date,facility,category,sales_yen,visitors\n2026-12-18,facility-a,lift_ticket,100000,20"),
      env(),
    );

    expect(response.status).toBe(201);
    expect(state.invalidatedFacilityIds).toEqual(["facility-a"]);
  });

  it("returns 400 with the handler error body when POST has invalid CSV", async () => {
    const response = await handlePostSalesRecords(request("POST", "date,facility,category,sales_yen,visitors\ninvalid"), env());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_request", messages: ["2行目: 列の数が5ではありません（1列）"] });
  });

  it("returns the handler's 400 limit response when POST exceeds 1MB", async () => {
    const response = await handlePostSalesRecords(request("POST", "x".repeat(1024 * 1024 + 1)), env());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_request", messages: ["送信できるデータは1MBまでです"] });
  });

  it("returns 201 and stores valid POST rows in the in-memory repository", async () => {
    const response = await handlePostSalesRecords(
      request("POST", "date,facility,category,sales_yen,visitors\n2026-12-18,facility-a,lift_ticket,100000,20\n2026-12-19,facility-a,shop,5000,"),
      env(),
    );

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ registeredCount: 2 });
    expect(state.records).toEqual([
      expect.objectContaining({ date: "2026-12-18", facilityId: "facility-a", category: "lift_ticket", salesYen: 100000, visitorCount: 20 }),
      expect.objectContaining({ date: "2026-12-19", facilityId: "facility-a", category: "shop", salesYen: 5000, visitorCount: null }),
    ]);
  });

  it("returns 400 and stores nothing when POST references a facility that is not registered", async () => {
    const response = await handlePostSalesRecords(
      request("POST", "date,facility,category,sales_yen,visitors\n2026-12-18,facility-z,lift_ticket,100000,20"),
      env(),
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "forbidden", messages: ["この操作を行う権限がありません"] });
    expect(state.records).toEqual([]);
  });

  it("returns 400 with the handler error body when GET has an invalid facilityId", async () => {
    const response = await handleGetSalesRecords(request("GET", undefined, "?facilityId=facility-z"), env());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "forbidden", messages: ["この操作を行う権限がありません"] });
  });
});

describe("sales record facility scope", () => {
  beforeEach(() => {
    state.authenticated = true;
    state.records = [];
    state.assignedFacilityIds = ["facility-a"];
  });

  it("lets a staff user register sales for an assigned facility", async () => {
    state.role = { id: "staff", name: "担当", kind: "custom", facilityScope: "assigned", permissions: [{ area: "sales-registration", operation: "write" }] };
    const response = await handlePostSalesRecords(request("POST", "date,facility,category,sales_yen,visitors\n2026-12-18,facility-a,shop,5000,"), env());
    expect(response.status).toBe(201);
  });

  it("refuses a staff user registering sales for a facility that is not assigned, and stores nothing", async () => {
    state.role = { id: "staff", name: "担当", kind: "custom", facilityScope: "assigned", permissions: [{ area: "sales-registration", operation: "write" }] };
    const response = await handlePostSalesRecords(
      request("POST", "date,facility,category,sales_yen,visitors\n2026-12-18,facility-a,shop,5000,\n2026-12-18,facility-b,shop,6000,"),
      env(),
    );
    expect(response.status).toBe(403);
    expect(state.records).toEqual([]);
  });

  it("refuses a staff user reading sales of an unassigned facility", async () => {
    state.role = { id: "staff", name: "担当", kind: "custom", facilityScope: "assigned", permissions: [{ area: "sales-registration", operation: "write" }] };
    const response = await handleGetSalesRecords(request("GET", undefined, "?facilityId=facility-b"), env());
    expect(response.status).toBe(403);
  });

  it("lets a superuser read any registered facility", async () => {
    state.role = { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] };
    const response = await handleGetSalesRecords(request("GET", undefined, "?facilityId=facility-b"), env());
    expect(response.status).toBe(200);
  });
});

describe("sales registration status handler", () => {
  beforeEach(() => {
    state.authenticated = true;
    state.role = { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] };
    state.records = [];
    state.assignedFacilityIds = ["facility-a"];
    state.status = false;
    state.statusFacilityIds = [];
  });

  it("returns whether a visible facility has a sales record", async () => {
    state.role = { id: "staff", name: "担当", kind: "custom", facilityScope: "assigned", permissions: [{ area: "season-pass-sales-plan", operation: "read" }] };
    state.assignedFacilityIds = ["facility-a"];
    state.status = true;

    const response = await handleGetSalesRegistrationStatus(request("GET"), env());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ registered: true });
    expect(state.statusFacilityIds).toEqual(["facility-a"]);
  });

  it("returns 401 without an authenticated user", async () => {
    state.authenticated = false;

    const response = await handleGetSalesRegistrationStatus(request("GET"), env());

    expect(response.status).toBe(401);
  });

  it("returns 403 when the role cannot read the season-pass sales plan", async () => {
    state.role = { id: "viewer", name: "閲覧", kind: "custom", facilityScope: "assigned", permissions: [] };

    const response = await handleGetSalesRegistrationStatus(request("GET"), env());

    expect(response.status).toBe(403);
  });

});
