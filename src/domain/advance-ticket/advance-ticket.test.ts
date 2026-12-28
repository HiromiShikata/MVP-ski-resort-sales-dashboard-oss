import { describe, expect, it } from "vitest";
import { InMemoryFacilityRepository } from "../facility/InMemoryFacilityRepository";
import { advanceTicketTypeLabels, advanceTicketTypes, registerAdvanceTicket, validateAdvanceTicketInput, type AdvanceTicketRecord, type AdvanceTicketRecordInput, type AdvanceTicketRecordRepository } from "./advance-ticket";

const valid: AdvanceTicketRecordInput = { facilityId: "facility-1", purchaseDate: "2026-11-01", usageDate: "2026-12-20", ticketType: "season_pass", ticketCount: 2, amountYen: 80000 };

describe("advance ticket types", () => {
  it("matches the stored ticket_type values and labels the season pass", () => {
    expect(advanceTicketTypes).toEqual(["full_day", "half_day", "multi_day", "season_pass"]);
    expect(advanceTicketTypes.map((type) => advanceTicketTypeLabels[type])).toEqual(["一日券", "半日券", "複数日券", "シーズン券"]);
  });
});

describe("validateAdvanceTicketInput", () => {
  it.each([
    { name: "valid input is accepted", body: valid, expected: { kind: "valid", input: valid } },
    { name: "purchase after usage is rejected", body: { ...valid, purchaseDate: "2026-12-21" }, expected: { kind: "invalid", errors: ["購入日は利用日以前にしてください"] } },
    { name: "unknown ticket type is rejected", body: { ...valid, ticketType: "golf" }, expected: { kind: "invalid", errors: ["券の種類は一日券・半日券・複数日券・シーズン券のいずれかを指定してください"] } },
    { name: "zero tickets is rejected", body: { ...valid, ticketCount: 0 }, expected: { kind: "invalid", errors: ["枚数は1以上の整数で入力してください"] } },
    { name: "negative amount is rejected", body: { ...valid, amountYen: -1 }, expected: { kind: "invalid", errors: ["金額は0以上の整数（円）で入力してください"] } },
    { name: "bad date is rejected", body: { ...valid, usageDate: "2026-02-30" }, expected: { kind: "invalid", errors: ["利用日は年月日（YYYY-MM-DD）で入力してください"] } },
  ])("$name", ({ body, expected }) => {
    expect(validateAdvanceTicketInput(body)).toEqual(expected);
  });
});

describe("registerAdvanceTicket", () => {
  it("stores the record for a registered facility", async () => {
    const stored: AdvanceTicketRecord[] = [];
    const records: AdvanceTicketRecordRepository = {
      insert: async (record) => {
        stored.push(record);
      },
      findByFacilityId: async () => stored,
    };
    const facilities = new InMemoryFacilityRepository();
    await facilities.insert({ id: "facility-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" });

    const outcome = await registerAdvanceTicket(records, facilities, valid, () => "ticket-1", "2026-12-22T00:00:00.000Z");

    expect(outcome).toEqual({ kind: "registered", record: { ...valid, id: "ticket-1", createdAtIso: "2026-12-22T00:00:00.000Z" } });
    expect(stored).toHaveLength(1);
  });

  it("stores nothing for an unregistered facility", async () => {
    const stored: AdvanceTicketRecord[] = [];
    const records: AdvanceTicketRecordRepository = { insert: async (record) => { stored.push(record); }, findByFacilityId: async () => stored };

    const outcome = await registerAdvanceTicket(records, new InMemoryFacilityRepository(), valid, () => "ticket-1", "2026-12-22T00:00:00.000Z");

    expect(outcome).toEqual({ kind: "unregistered_facility" });
    expect(stored).toEqual([]);
  });
});
