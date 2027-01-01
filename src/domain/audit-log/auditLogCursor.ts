import type { AuditLog } from "./auditLog";

export const AUDIT_LOG_PAGE_SIZE = 50;

function encode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decode(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error("invalid cursor");
  }
  const binary = atob(
    value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "="),
  );
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export function encodeAuditLogCursor(input: { createdAt: string; id: string }): string {
  return encode(new TextEncoder().encode(JSON.stringify(input)));
}

export function decodeAuditLogCursor(
  cursor: string,
): { kind: "valid"; createdAt: string; id: string } | { kind: "invalid" } {
  try {
    const value = JSON.parse(new TextDecoder().decode(decode(cursor))) as Record<string, unknown>;
    if (typeof value.createdAt !== "string" || typeof value.id !== "string") {
      return { kind: "invalid" };
    }
    return { kind: "valid", createdAt: value.createdAt, id: value.id };
  } catch {
    return { kind: "invalid" };
  }
}

export function buildAuditLogPage(input: {
  rows: AuditLog[];
}): { logs: AuditLog[]; nextCursor: string | null } {
  const logs = input.rows.slice(0, AUDIT_LOG_PAGE_SIZE);
  return {
    logs,
    nextCursor:
      input.rows.length > AUDIT_LOG_PAGE_SIZE
        ? encodeAuditLogCursor({
            createdAt: logs[AUDIT_LOG_PAGE_SIZE - 1].createdAt,
            id: logs[AUDIT_LOG_PAGE_SIZE - 1].id,
          })
        : null,
  };
}
