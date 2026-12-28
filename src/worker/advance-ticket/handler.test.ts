import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Facility } from "../../domain/facility/facility";
import type { Role } from "../../domain/auth/permission";
import { advanceTicketTypes, type AdvanceTicketRecord } from "../../domain/advance-ticket/advance-ticket";
import type { Env } from "../index";
import { handlePostAdvanceTicket } from "./handler";

const state = vi.hoisted(() => ({
  role: { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] } as Role,
  facilityIds: ["facility-a"],
  records: [] as AdvanceTicketRecord[],
  invalidatedFacilityIds: [] as string[],
}));

vi.mock("../session/find-authenticated-user", () => ({
  findAuthenticatedUser: vi.fn(() =>
    Promise.resolve({ id: "user-1", loginId: "demo", displayName: "デモ", tenantId: "tenant-1", tenantName: "テナント", role: state.role }),
  ),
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
      return ["facility-a"];
    }
  },
}));

vi.mock("../../adapter/d1/D1FacilityRepository", () => ({
  D1FacilityRepository: class {
    async findById(facilityId: string): Promise<Facility | null> {
      return state.facilityIds.includes(facilityId)
        ? { id: facilityId, tenantId: "tenant-1", name: facilityId, facilityType: "ski_resort", jmaAreaCode: "140000", createdAtIso: "2026-12-01T00:00:00.000Z" }
        : null;
    }

    async findExistingIds(facilityIds: string[]): Promise<string[]> {
      return facilityIds.filter((facilityId) => state.facilityIds.includes(facilityId));
    }
  },
}));

vi.mock("../../adapter/d1/D1AdvanceTicketRecordRepository", () => ({
  D1AdvanceTicketRecordRepository: class {
    async insert(record: AdvanceTicketRecord) {
      state.records.push(record);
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

function env(): Env {
  const DB = { prepare: () => ({ bind: (facilityId: string) => ({ first: async () => state.facilityIds.includes(facilityId) ? { tenant_id: "tenant-1" } : null }) }) } as unknown as D1Database;
  return { DB, ASSETS: {} as Fetcher };
}

function request(body: unknown): Request {
  return new Request("https://example.test/api/advance-tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: "sid=session" },
    body: JSON.stringify(body),
  });
}

const validBody = {
  facilityId: "facility-a",
  purchaseDate: "2026-12-01",
  usageDate: "2026-12-18",
  ticketType: advanceTicketTypes[0],
  ticketCount: 2,
  amountYen: 10000,
};

beforeEach(() => {
  state.records = [];
  state.invalidatedFacilityIds = [];
});

describe("handlePostAdvanceTicket", () => {
  it("stores the registered advance ticket", async () => {
    const response = await handlePostAdvanceTicket(request(validBody), env());

    expect(response.status).toBe(201);
    expect(state.records.map((record) => record.facilityId)).toEqual(["facility-a"]);
  });

  it("clears the cached AI explanation of the facility whose advance ticket was registered", async () => {
    const response = await handlePostAdvanceTicket(request(validBody), env());

    expect(response.status).toBe(201);
    expect(state.invalidatedFacilityIds).toEqual(["facility-a"]);
  });

  it("does not clear the cache when the facility is not assigned to the user", async () => {
    const response = await handlePostAdvanceTicket(request({ ...validBody, facilityId: "facility-z" }), env());

    expect(response.status).toBe(403);
    expect(state.invalidatedFacilityIds).toEqual([]);
  });
});
