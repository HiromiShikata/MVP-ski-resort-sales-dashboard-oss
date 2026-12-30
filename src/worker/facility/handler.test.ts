import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Facility } from "../../domain/facility/facility";
import type { Role } from "../../domain/auth/permission";
import type { Env } from "../index";
import { handleGetFacilities, handlePostFacility } from "./handler";

const state = vi.hoisted(() => ({
  authenticated: true,
  role: { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] } as Role,
  userId: "user-1",
  facilities: [] as Facility[],
  assignedFacilityIds: [] as string[],
}));

vi.mock("../session/find-authenticated-user", () => ({
  findAuthenticatedUser: vi.fn(() =>
    state.authenticated
      ? Promise.resolve({ id: state.userId, loginId: "demo", displayName: "デモ", tenantId: "tenant-1", tenantName: "テナント", role: state.role })
      : Promise.resolve(null),
  ),
}));

vi.mock("../../adapter/d1/D1PermissionGrantRepository", () => ({
  D1PermissionGrantRepository: class {
    async findAll() {
      return [];
    }
  },
}));

vi.mock("../../adapter/d1/D1FacilityRepository", () => ({
  D1FacilityRepository: class {
    async insert(facility: Facility): Promise<void> {
      state.facilities = [...state.facilities, facility];
    }

    async findAll(): Promise<Facility[]> {
      return state.facilities;
    }
  },
}));

vi.mock("../../adapter/d1/D1UserFacilityAssignmentRepository", () => ({
  D1UserFacilityAssignmentRepository: class {
    async findAssignedFacilityIds(): Promise<string[]> {
      return state.assignedFacilityIds;
    }
  },
}));

const north: Facility = { id: "facility-1", tenantId: "tenant-1", name: "北の森スキー場", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" };
const south: Facility = { id: "facility-2", tenantId: "tenant-1", name: "南の丘ゴルフ場", facilityType: "golf_course", jmaAreaCode: "150000", createdAtIso: "2026-12-02T00:00:00.000Z" };

function env(release: Partial<Pick<Env, "SEASON_PASS_SALES_PLAN_RELEASED" | "AREA_VISITOR_FORECAST_RELEASED">> = {}): Env {
  return { DB: {} as D1Database, ASSETS: {} as Fetcher, ...release };
}

function postRequest(body: unknown): Request {
  return new Request("https://example.test/api/facilities", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: "sid=session" },
    body: JSON.stringify(body),
  });
}

function getRequest(): Request {
  return new Request("https://example.test/api/facilities", { headers: { Cookie: "sid=session" } });
}

describe("facility handlers", () => {
  beforeEach(() => {
    state.authenticated = true;
    state.role = { id: "super_admin", name: "SuperAdmin", kind: "super_admin", facilityScope: "all", permissions: [] };
    state.userId = "user-1";
    state.facilities = [north, south];
    state.assignedFacilityIds = [];
    vi.stubGlobal("crypto", { randomUUID: () => "generated-facility-id" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns 401 when POST has no session and stores nothing", async () => {
    state.authenticated = false;
    state.facilities = [];

    const response = await handlePostFacility(postRequest({ name: "施設", facilityType: "ski_resort", jmaAreaCode: "200000" }), env());

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthenticated", messages: ["ログインしてください"] });
    expect(state.facilities).toEqual([]);
  });

  it("returns 403 and stores nothing when the role cannot register facilities", async () => {
    state.role = { id: "role-custom", name: "閲覧", kind: "custom", facilityScope: "assigned", permissions: [] };
    state.facilities = [];

    const response = await handlePostFacility(postRequest({ name: "施設", facilityType: "ski_resort", jmaAreaCode: "200000" }), env());

    expect(response.status).toBe(403);
    expect(state.facilities).toEqual([]);
  });

  it("returns 400 with every validation message and stores nothing for an invalid body", async () => {
    state.facilities = [];

    const response = await handlePostFacility(postRequest({ name: "", facilityType: "snow_park", jmaAreaCode: "999999" }), env());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "invalid_request",
      messages: [
        "施設名は1〜50文字で入力してください",
        "施設の種類はスキー場・ゴルフ場・温浴施設・その他のいずれかを指定してください",
        "気象庁の予報地域コードが正しくありません",
      ],
    });
    expect(state.facilities).toEqual([]);
  });

  it("returns 201 with the registered facility", async () => {
    state.facilities = [];

    const response = await handlePostFacility(postRequest({ name: "北の森スキー場", facilityType: "ski_resort", jmaAreaCode: "200000" }), env());

    expect(response.status).toBe(201);
    const expected = {
      id: "generated-facility-id",
      name: "北の森スキー場",
      facilityType: "ski_resort",
      jmaAreaCode: "200000",
      createdAtIso: expect.any(String),
    };
    expect(await response.json()).toEqual({ facility: expected });
    expect(state.facilities).toEqual([expect.objectContaining({ id: "generated-facility-id", name: "北の森スキー場" })]);
  });

  it("lists every registered facility for a role that sees all facilities", async () => {
    const response = await handleGetFacilities(getRequest(), env());

    expect(response.status).toBe(200);
    expect((await response.json() as { facilities: Facility[] }).facilities.map((facility) => facility.id)).toEqual(["facility-1", "facility-2"]);
  });

  it("lists only the assigned facilities for a staff role", async () => {
    state.role = { id: "role-custom", name: "担当", kind: "custom", facilityScope: "assigned", permissions: [{ area: "daily-sales-weather", operation: "read" }] };
    state.assignedFacilityIds = ["facility-2"];

    const response = await handleGetFacilities(getRequest(), env());

    expect((await response.json() as { facilities: Facility[] }).facilities.map((facility) => facility.id)).toEqual(["facility-2"]);
  });

  it("returns 401 when GET has no session", async () => {
    state.authenticated = false;

    const response = await handleGetFacilities(getRequest(), env());

    expect(response.status).toBe(401);
  });

  it.each([
    ["season-pass-sales-plan", "SEASON_PASS_SALES_PLAN_RELEASED", "season-pass-sales-plan"],
    ["area-visitor-forecast", "AREA_VISITOR_FORECAST_RELEASED", "area-visitor-forecast"],
  ] as const)("lists only assigned facilities when %s read permission is released", async (_name, releaseVariable, area) => {
    state.role = { id: "role-custom", name: "担当", kind: "custom", facilityScope: "assigned", permissions: [{ area, operation: "read" }] };
    state.assignedFacilityIds = ["facility-2"];
    const response = await handleGetFacilities(getRequest(), env({ [releaseVariable]: "true" }));

    expect(response.status).toBe(200);
    expect((await response.json() as { facilities: Facility[] }).facilities.map((facility) => facility.id)).toEqual(["facility-2"]);
  });

  it.each([
    ["season-pass-sales-plan", "SEASON_PASS_SALES_PLAN_RELEASED", "season-pass-sales-plan"],
    ["area-visitor-forecast", "AREA_VISITOR_FORECAST_RELEASED", "area-visitor-forecast"],
  ] as const)("keeps %s read permission forbidden when its release switch is off", async (_name, releaseVariable, area) => {
    state.role = { id: "role-custom", name: "担当", kind: "custom", facilityScope: "assigned", permissions: [{ area, operation: "read" }] };
    state.assignedFacilityIds = ["facility-2"];
    const response = await handleGetFacilities(getRequest(), env({ [releaseVariable]: "false" }));

    expect(response.status).toBe(403);
  });

  it("keeps GET facilities forbidden for a role with neither released screen permission", async () => {
    state.role = { id: "role-custom", name: "担当", kind: "custom", facilityScope: "assigned", permissions: [] };

    const response = await handleGetFacilities(getRequest(), env({ SEASON_PASS_SALES_PLAN_RELEASED: "true", AREA_VISITOR_FORECAST_RELEASED: "true" }));

    expect(response.status).toBe(403);
  });
});
