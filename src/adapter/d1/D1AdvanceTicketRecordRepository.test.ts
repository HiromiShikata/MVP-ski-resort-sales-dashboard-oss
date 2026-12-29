import type { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import type { AdvanceTicketRecord } from "../../domain/advance-ticket/advance-ticket";
import { D1AdvanceTicketRecordRepository } from "./D1AdvanceTicketRecordRepository";
import { openMigratedDatabase } from "./sqlite-d1-double";

const openDatabases: DatabaseSync[] = [];

afterEach(() => {
  for (const database of openDatabases.splice(0)) database.close();
});

describe("D1AdvanceTicketRecordRepository", () => {
  it("stores records and returns them for their facility in usage-date order", async () => {
    const { database, d1 } = openMigratedDatabase([
      "0001_init_auth.sql",
      "0003_create_facilities.sql",
      "0004_create_advance_ticket_record.sql",
    ]);
    openDatabases.push(database);
    database.exec(
      "INSERT INTO facilities (id, tenant_id, name, facility_type, jma_area_code, created_at) VALUES ('facility-1', 'tenant-operator', '北の森', 'ski_resort', '200000', '2026-12-01T00:00:00.000Z')",
    );
    const repository = new D1AdvanceTicketRecordRepository(
      d1 as unknown as D1Database,
    );
    const later: AdvanceTicketRecord = {
      id: "ticket-2",
      facilityId: "facility-1",
      purchaseDate: "2026-11-01",
      usageDate: "2027-01-10",
      ticketType: "season_pass",
      ticketCount: 1,
      amountYen: 90000,
      createdAtIso: "2026-12-22T00:00:00.000Z",
    };
    const earlier: AdvanceTicketRecord = {
      id: "ticket-1",
      facilityId: "facility-1",
      purchaseDate: "2026-10-01",
      usageDate: "2026-12-20",
      ticketType: "full_day",
      ticketCount: 4,
      amountYen: 24000,
      createdAtIso: "2026-12-22T00:00:00.000Z",
    };

    await repository.insert(later);
    await repository.insert(earlier);

    expect(await repository.findByFacilityId("facility-1")).toEqual([
      earlier,
      later,
    ]);
    expect(await repository.findByFacilityId("facility-other")).toEqual([]);
  });
});
