import { describe, expect, it } from "vitest";
import { AUDIT_LOG_PAGE_SIZE, buildAuditLogPage, decodeAuditLogCursor, encodeAuditLogCursor } from "./auditLogCursor";
import type { AuditLog } from "./auditLog";
const cursor = { createdAt: "2026-01-02T03:04:05.000Z", id: "log-1" };
const log = (id: string): AuditLog => ({ id, tenantId: "tenant", actorUserId: null, actorLoginId: null, action: "login.succeeded", target: null, ipAddress: null, createdAt: `2026-01-02T03:04:${id === "log-1" ? "05" : "04"}.000Z` });

describe("audit log cursors and pages", () => {
  it("round-trips a cursor as base64url JSON", () => { const encoded = encodeAuditLogCursor(cursor); expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/); expect(decodeAuditLogCursor(encoded)).toEqual({ kind: "valid", ...cursor }); });
  it.each(["!", "e30", "eyJjcmVhdGVkQXQiOjF9"]) ("rejects malformed cursor %s", value => expect(decodeAuditLogCursor(value)).toEqual({ kind: "invalid" }));
  it("returns up to fifty rows and a cursor from the fiftieth row only when there is another page", () => { const rows = Array.from({ length: AUDIT_LOG_PAGE_SIZE + 1 }, (_, index) => log(`log-${index}`)); const page = buildAuditLogPage({ rows }); expect(page.logs).toHaveLength(50); expect(page.nextCursor).not.toBeNull(); });
  it("does not create a next cursor for at most fifty rows", () => expect(buildAuditLogPage({ rows: [log("log-1")] }).nextCursor).toBeNull());
});
