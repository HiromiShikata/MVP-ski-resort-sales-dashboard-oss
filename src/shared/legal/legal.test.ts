import { describe, expect, it } from "vitest";
import { legalDocuments } from "./index";

describe("legal documents", () => {
  it("contains the three draft documents in the approved order", () => {
    expect(legalDocuments.map(({ id }) => id)).toEqual(["terms_of_service", "privacy_policy", "specified_commercial_transactions"]);
    expect(new Set(legalDocuments.map(({ id }) => id)).size).toBe(3);
    for (const document of legalDocuments) {
      expect(document.version).toBe("draft");
      expect(document.body).toMatch(/^.*準備中。$/);
      expect(document.body).not.toContain("\n");
    }
  });
});
