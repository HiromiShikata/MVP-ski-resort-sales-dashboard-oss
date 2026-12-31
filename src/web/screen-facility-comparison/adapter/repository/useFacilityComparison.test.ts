import { describe, expect, it } from "vitest";
import { loadFacilityComparisonRecords } from "./useFacilityComparison";

type FakeResponse = { ok: boolean; status: number; json(): Promise<unknown> };

function jsonResponse(body: unknown, status = 200): FakeResponse {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

describe("loadFacilityComparisonRecords", () => {
  it("reads sales and advance tickets of every given facility and joins them", async () => {
    const requested: string[] = [];
    const fetchJson = async (url: string): Promise<FakeResponse> => {
      requested.push(url);
      if (url.includes("/api/sales-records")) return jsonResponse({ records: [{ date: "2026-12-31", facilityId: url.includes("a%20b") ? "a b" : "other", category: "liftTicket", salesYen: 1000, visitorCount: null }] });
      return jsonResponse({ records: [{ facilityId: "other", usageDate: "2026-12-30", amountYen: 500 }] });
    };

    const loaded = await loadFacilityComparisonRecords(["a b", "other"], fetchJson);

    expect(requested).toEqual(expect.arrayContaining([
      expect.stringContaining("/api/sales-records?facilityId=a%20b"),
      expect.stringContaining("/api/advance-tickets?facilityId=other"),
    ]));
    expect(loaded.records).toHaveLength(2);
    expect(loaded.advanceTickets).toEqual([
      { facilityId: "other", usageDate: "2026-12-30", amountYen: 500 },
      { facilityId: "other", usageDate: "2026-12-30", amountYen: 500 },
    ]);
  });

  it("returns empty records without requesting anything when no facility is given", async () => {
    const requested: string[] = [];
    const loaded = await loadFacilityComparisonRecords([], async (url) => {
      requested.push(url);
      return jsonResponse({});
    });

    expect(requested).toEqual([]);
    expect(loaded).toEqual({ records: [], advanceTickets: [], advanceTicketUnavailableFacilityIds: [] });
  });

  it("keeps the sales of a facility whose advance tickets are refused with 403, and marks those tickets unavailable", async () => {
    const fetchJson = async (url: string): Promise<FakeResponse> => {
      if (url.includes("/api/sales-records")) return jsonResponse({ records: [{ date: "2026-12-31", facilityId: "facility-a", category: "liftTicket", salesYen: 1000, visitorCount: null }] });
      if (url.includes("facilityId=facility-a")) return jsonResponse({ error: "forbidden" }, 403);
      return jsonResponse({ records: [{ facilityId: "facility-b", usageDate: "2026-12-30", amountYen: 500 }] });
    };

    const loaded = await loadFacilityComparisonRecords(["facility-a", "facility-b"], fetchJson);

    expect(loaded.records).toEqual(expect.arrayContaining([expect.objectContaining({ facilityId: "facility-a", salesYen: 1000 })]));
    expect(loaded.advanceTickets).toEqual([{ facilityId: "facility-b", usageDate: "2026-12-30", amountYen: 500 }]);
    expect(loaded.advanceTicketUnavailableFacilityIds).toEqual(["facility-a"]);
  });

  it("still rejects when advance tickets fail for a reason other than 403", async () => {
    const fetchJson = async (url: string): Promise<FakeResponse> => {
      if (url.includes("/api/sales-records")) return jsonResponse({ records: [] });
      return jsonResponse({ error: "server" }, 500);
    };

    await expect(loadFacilityComparisonRecords(["facility-a"], fetchJson)).rejects.toThrow("前売り券の読み込みに失敗しました（HTTP 500）");
  });

  it("rejects when a facility's sales request is refused, so no partial comparison is shown", async () => {
    const fetchJson = async (url: string): Promise<FakeResponse> =>
      url.includes("/api/sales-records") ? jsonResponse({ error: "forbidden" }, 403) : jsonResponse({ records: [] });

    await expect(loadFacilityComparisonRecords(["facility-a"], fetchJson)).rejects.toThrow("売上の読み込みに失敗しました（HTTP 403）");
  });
});
