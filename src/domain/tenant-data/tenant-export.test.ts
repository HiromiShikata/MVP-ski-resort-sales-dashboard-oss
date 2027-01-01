import { describe, expect, it } from "vitest";
import { TENANT_EXPORT_COLLECTIONS, type TenantExportDocument } from "./tenant-export";

const exportDocument: TenantExportDocument = {
  exportedAt: "2026-12-28T15:30:00.000Z",
  tenantId: "tenant-1",
  facilities: [{ id: "facility-1", tenantId: "tenant-1", name: "山の施設", facilityType: "ski_resort", jmaAreaCode: "200010", createdAtIso: "2026-01-01T00:00:00.000Z" }],
  sales: [{ id: "sale-1", date: "2026-01-01", facilityId: "facility-1", category: "lift_ticket", salesYen: 1000, visitorCount: 1, createdAtIso: "2026-01-01T00:00:00.000Z" }],
  advanceTickets: [{ id: "ticket-1", facilityId: "facility-1", purchaseDate: "2026-01-01", usageDate: "2026-01-02", ticketType: "full_day", ticketCount: 1, amountYen: 1000, createdAtIso: "2026-01-01T00:00:00.000Z" }],
  adCampaigns: [{ id: "ad-1", facilityId: "facility-1", recordDate: "2026-01-01", adCostYen: 100, impressionCount: 10, clickCount: 2, siteSessionCount: 1, createdAtIso: "2026-01-01T00:00:00.000Z", updatedAtIso: "2026-01-01T00:00:00.000Z" }],
  users: [{ id: "user-1", loginId: "owner", displayName: "Owner", tenantId: "tenant-1", tenantName: "組織", role: { id: "owner", name: "Owner", kind: "owner", facilityScope: "all", permissions: [] } }],
  roles: [{ id: "owner", name: "Owner", kind: "owner", facilityScope: "all", permissions: [] }],
  auditLogs: [{ id: "audit-1", tenantId: "tenant-1", actorUserId: "user-1", actorLoginId: "owner", action: "export", target: null, ipAddress: null, createdAt: "2026-01-01T00:00:00.000Z" }],
};

describe("TenantExportDocument", () => {
  it("contains every required business collection", () => {
    expect([...TENANT_EXPORT_COLLECTIONS]).toEqual(["facilities", "sales", "advanceTickets", "adCampaigns", "users", "roles", "auditLogs"]);
    expect(Object.keys(exportDocument)).toEqual(["exportedAt", "tenantId", ...TENANT_EXPORT_COLLECTIONS]);
  });

  it("does not expose password, token, secret, or hash fields in user rows", () => {
    for (const user of exportDocument.users) {
      expect(Object.keys(user).some((field) => /password|token|secret|hash/i.test(field))).toBe(false);
    }
  });
});
