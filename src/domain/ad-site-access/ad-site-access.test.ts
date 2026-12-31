import { describe, expect, it } from "vitest";
import { InMemoryFacilityRepository } from "../facility/InMemoryFacilityRepository";
import { registerAdSiteAccess, validateAdSiteAccessInput, type AdSiteAccessRecord, type AdSiteAccessRecordRepository } from "./ad-site-access";

const valid = { facilityId: "facility-1", recordDate: "2026-12-20", adCostYen: 50000, impressionCount: 120000, clickCount: 900, siteSessionCount: 4100 };

describe("validateAdSiteAccessInput", () => {
  it.each([
    { name: "valid input is accepted", body: valid, expected: { kind: "valid", input: valid } },
    { name: "negative ad cost is rejected", body: { ...valid, adCostYen: -1 }, expected: { kind: "invalid", errors: ["広告費は0以上の整数（円）で入力してください"] } },
    { name: "fractional clicks are rejected", body: { ...valid, clickCount: 1.5 }, expected: { kind: "invalid", errors: ["クリック数は0以上の整数で入力してください"] } },
    { name: "missing site sessions are rejected", body: { ...valid, siteSessionCount: undefined }, expected: { kind: "invalid", errors: ["サイトのアクセス数は0以上の整数で入力してください"] } },
  ])("$name", ({ body, expected }) => {
    expect(validateAdSiteAccessInput(body)).toEqual(expected);
  });
});

describe("registerAdSiteAccess", () => {
  it("upserts the record for a registered facility", async () => {
    const stored: AdSiteAccessRecord[] = [];
    const records: AdSiteAccessRecordRepository = {
      upsert: async (record) => {
        stored.push(record);
      },
      findByFacilityId: async () => stored,
    };
    const facilities = new InMemoryFacilityRepository();
    await facilities.insert({ id: "facility-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" });

    const outcome = await registerAdSiteAccess(records, facilities, valid, () => "ad-1", "2026-12-22T00:00:00.000Z");

    expect(outcome).toEqual({
      kind: "registered",
      record: { ...valid, id: "ad-1", createdAtIso: "2026-12-22T00:00:00.000Z", updatedAtIso: "2026-12-22T00:00:00.000Z" },
    });
  });

  it("stores nothing for an unregistered facility", async () => {
    let called = false;
    const records: AdSiteAccessRecordRepository = {
      upsert: async () => {
        called = true;
      },
      findByFacilityId: async () => [],
    };

    const outcome = await registerAdSiteAccess(records, new InMemoryFacilityRepository(), valid, () => "ad-1", "2026-12-22T00:00:00.000Z");

    expect(outcome).toEqual({ kind: "unregistered_facility" });
    expect(called).toBe(false);
  });
});
