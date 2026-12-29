import { describe, expect, it } from "vitest";
import { DOCUMENT_KINDS, checkDocumentVersions, createDocumentConsentRecords } from "./document-consent";

const versions = { terms_of_service: "terms-v1", privacy_policy: "privacy-v3" };
const CONSENTED_AT = new Date("2026-12-28T15:30:00.000Z");

describe("checkDocumentVersions", () => {
  it.each([
    { submitted: versions, current: versions, expected: { ok: true } },
    { submitted: { ...versions, terms_of_service: "terms-v0" }, current: versions, expected: { ok: false, error: "document_version_changed" } },
    { submitted: { ...versions, privacy_policy: "privacy-v2" }, current: versions, expected: { ok: false, error: "document_version_changed" } },
  ])("checks both submitted document versions", ({ submitted, current, expected }) => {
    expect(checkDocumentVersions({ submitted, current })).toEqual(expected);
  });
});

describe("createDocumentConsentRecords", () => {
  it("creates the two versioned records in document-kind order", () => {
    let nextId = 0;
    expect(createDocumentConsentRecords({ tenantId: "tenant-1", userId: "user-1", versions, consentedAt: CONSENTED_AT, ipAddress: "192.0.2.1", newId: () => `consent-${++nextId}` })).toEqual([
      { id: "consent-1", tenantId: "tenant-1", userId: "user-1", document: "terms_of_service", version: "terms-v1", consentedAt: CONSENTED_AT.toISOString(), ipAddress: "192.0.2.1" },
      { id: "consent-2", tenantId: "tenant-1", userId: "user-1", document: "privacy_policy", version: "privacy-v3", consentedAt: CONSENTED_AT.toISOString(), ipAddress: "192.0.2.1" },
    ]);
    expect(DOCUMENT_KINDS).toEqual(["terms_of_service", "privacy_policy"]);
  });
});
