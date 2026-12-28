import { describe, expect, it } from "vitest";
import { registerSalesRecords } from "../../domain/sales-record/sales-record";
import { InMemoryFacilityRepository } from "../../domain/facility/InMemoryFacilityRepository";
import { InMemorySalesRecordRepository } from "./InMemorySalesRecordRepository";

async function seedFacilities(ids: string[]): Promise<InMemoryFacilityRepository> {
  const facilities = new InMemoryFacilityRepository();
  for (const id of ids) {
    await facilities.insert({ id, name: id, facilityType: "ski_resort", jmaAreaCode: "140000", createdAtIso: "2026-12-01T00:00:00.000Z" });
  }
  return facilities;
}

describe("registerSalesRecords", () => {
  it("stores records and overwrites the same facility, date and category", async () => {
    const repository = new InMemorySalesRecordRepository();
    let sequence = 0;
    const createId = () => `id-${(sequence += 1)}`;
    const facilities = await seedFacilities(["facility-a", "facility-b"]);
    await registerSalesRecords(
      repository,
      facilities,
      [
        { date: "2026-12-01", facilityId: "facility-a", category: "lift_ticket", salesYen: 1000, visitorCount: 10 },
        { date: "2026-12-02", facilityId: "facility-a", category: "shop", salesYen: 200, visitorCount: null },
        { date: "2026-12-01", facilityId: "facility-b", category: "shop", salesYen: 300, visitorCount: null },
      ],
      createId,
      "2026-12-18T00:00:00.000Z",
    );
    await registerSalesRecords(
      repository,
      facilities,
      [{ date: "2026-12-01", facilityId: "facility-a", category: "lift_ticket", salesYen: 1500, visitorCount: 12 }],
      createId,
      "2026-12-18T01:00:00.000Z",
    );
    expect(await repository.findByFacilityId("facility-a")).toEqual([
      { id: "id-2", date: "2026-12-02", facilityId: "facility-a", category: "shop", salesYen: 200, visitorCount: null, createdAtIso: "2026-12-18T00:00:00.000Z" },
      { id: "id-1", date: "2026-12-01", facilityId: "facility-a", category: "lift_ticket", salesYen: 1500, visitorCount: 12, createdAtIso: "2026-12-18T01:00:00.000Z" },
    ]);
    expect(await repository.findByFacilityId("facility-c")).toEqual([]);
  });

  it("stores nothing and reports the unregistered facility when any referenced facility is not registered", async () => {
    const repository = new InMemorySalesRecordRepository();
    const facilities = await seedFacilities(["facility-a"]);
    const outcome = await registerSalesRecords(
      repository,
      facilities,
      [
        { date: "2026-12-01", facilityId: "facility-a", category: "shop", salesYen: 100, visitorCount: null },
        { date: "2026-12-01", facilityId: "facility-z", category: "shop", salesYen: 200, visitorCount: null },
      ],
      () => "id-1",
      "2026-12-18T00:00:00.000Z",
    );
    expect(outcome).toEqual({ kind: "unregistered_facility", facilityIds: ["facility-z"] });
    expect(await repository.findByFacilityId("facility-a")).toEqual([]);
  });
});
