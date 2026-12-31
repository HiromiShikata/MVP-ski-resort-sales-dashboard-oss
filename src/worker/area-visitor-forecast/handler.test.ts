import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "../../domain/auth/permission";
import type { Env } from "../index";
import { handleGetAreaVisitorForecast } from "./handler";

const state = vi.hoisted(() => ({ authenticated: true, role: { id: "owner", name: "Owner", kind: "owner", facilityScope: "all", permissions: [] } as Role }));
vi.mock("../session/find-authenticated-user", () => ({ findAuthenticatedUser: vi.fn(() => state.authenticated ? Promise.resolve({ id: "user", loginId: "owner", displayName: "Owner", tenantId: "tenant", tenantName: "tenant", role: state.role }) : Promise.resolve(null)) }));
vi.mock("../../domain/area-visitor-forecast/area-visitor-forecast", () => ({ parseAreaVisitorForecast: vi.fn((value: unknown) => ({ ok: true, value })) }));

function env(): Env { return { DB: {} as D1Database, ASSETS: {} as Fetcher }; }
function request(): Request { return new Request("https://example.test/api/area-visitor-forecast", { headers: { Cookie: "sid=session" } }); }

describe("handleGetAreaVisitorForecast", () => {
  beforeEach(() => { state.authenticated = true; state.role = { id: "owner", name: "Owner", kind: "owner", facilityScope: "all", permissions: [] }; });
  it("returns 401 or 403 before reading forecast data", async () => {
    state.authenticated = false;
    expect((await handleGetAreaVisitorForecast(request(), env())).status).toBe(401);
    state.authenticated = true;
    state.role = { id: "viewer", name: "閲覧", kind: "custom", facilityScope: "assigned", permissions: [] };
    expect((await handleGetAreaVisitorForecast(request(), env())).status).toBe(403);
  });
  it("returns the area forecast for an authorized reader", async () => {
    const response = await handleGetAreaVisitorForecast(request(), env());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(expect.objectContaining({ area: expect.any(String), forecast: expect.any(Object), accuracy: expect.any(Array) }));
  });
});
