import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "../../domain/auth/permission";
import type { Env } from "../index";
import { handleGetMarketTicketPrice } from "./handler";

const state = vi.hoisted(() => ({ authenticated: true, role: { id: "owner", name: "Owner", kind: "owner", facilityScope: "all", permissions: [] } as Role }));
vi.mock("../session/find-authenticated-user", () => ({ findAuthenticatedUser: vi.fn(() => state.authenticated ? Promise.resolve({ id: "user", loginId: "owner", displayName: "Owner", tenantId: "tenant", tenantName: "tenant", role: state.role }) : Promise.resolve(null)) }));
vi.mock("../../domain/market-ticket-price/market-ticket-price", () => ({ parseMarketTicketPrice: vi.fn((value: unknown) => ({ ok: true, value })) }));

function env(): Env { return { DB: {} as D1Database, ASSETS: {} as Fetcher }; }
function request(): Request { return new Request("https://example.test/api/market-ticket-price", { headers: { Cookie: "sid=session" } }); }

describe("handleGetMarketTicketPrice", () => {
  beforeEach(() => { state.authenticated = true; state.role = { id: "owner", name: "Owner", kind: "owner", facilityScope: "all", permissions: [] }; });
  it("requires authentication and the market price permission", async () => {
    state.authenticated = false;
    expect((await handleGetMarketTicketPrice(request(), env())).status).toBe(401);
    state.authenticated = true;
    state.role = { id: "viewer", name: "閲覧", kind: "custom", facilityScope: "assigned", permissions: [] };
    expect((await handleGetMarketTicketPrice(request(), env())).status).toBe(403);
  });
  it("returns parsed public data without a daysMedian field", async () => {
    const response = await handleGetMarketTicketPrice(request(), env());
    expect(response.status).toBe(200);
    const body = await response.json() as { soldOut?: Array<Record<string, unknown>> };
    const serialized = JSON.stringify(body);
    expect(serialized).not.toContain("daysMedian");
    expect(body.soldOut?.[0]).toEqual(expect.objectContaining({ daysMin: expect.anything(), daysMax: expect.anything() }));
    expect(Object.keys(body.soldOut?.[0] ?? {}).sort()).toEqual(["announcementCount", "datedCount", "daysMax", "daysMin", "limitPublished", "soldOutWithin7DaysCount"].sort());
  });
});
