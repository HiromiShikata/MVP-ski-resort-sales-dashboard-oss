export const DOCUMENT_KINDS = ["terms_of_service", "privacy_policy"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];
export type DocumentVersions = Record<DocumentKind, string>;

export function checkDocumentVersions(input: { submitted: DocumentVersions; current: DocumentVersions }): { ok: true } | { ok: false; error: "document_version_changed" } {
  return DOCUMENT_KINDS.every((kind) => input.submitted[kind] === input.current[kind]) ? { ok: true } : { ok: false, error: "document_version_changed" };
}

export interface DocumentConsentRecord { id: string; tenantId: string; userId: string; document: DocumentKind; version: string; consentedAt: string; ipAddress: string | null }
export function createDocumentConsentRecords(input: { tenantId: string; userId: string; versions: DocumentVersions; consentedAt: Date; ipAddress: string | null; newId: () => string }): DocumentConsentRecord[] {
  const consentedAt = input.consentedAt.toISOString();
  return DOCUMENT_KINDS.map((document) => ({ id: input.newId(), tenantId: input.tenantId, userId: input.userId, document, version: input.versions[document], consentedAt, ipAddress: input.ipAddress }));
}
export interface TenantDocumentConsentStore { saveAll(records: DocumentConsentRecord[]): Promise<void> }
