import type { AdvanceTicketRecord, AdvanceTicketRecordRepository, AdvanceTicketType } from "../../domain/advance-ticket/advance-ticket";

type AdvanceTicketRow = {
  id: string;
  facility_id: string;
  purchase_date: string;
  usage_date: string;
  ticket_type: AdvanceTicketType;
  ticket_count: number;
  amount_yen: number;
  created_at: string;
};

const selectColumns = "id, facility_id, purchase_date, usage_date, ticket_type, ticket_count, amount_yen, created_at";

function toRecord(row: AdvanceTicketRow): AdvanceTicketRecord {
  return {
    id: row.id,
    facilityId: row.facility_id,
    purchaseDate: row.purchase_date,
    usageDate: row.usage_date,
    ticketType: row.ticket_type,
    ticketCount: row.ticket_count,
    amountYen: row.amount_yen,
    createdAtIso: row.created_at,
  };
}

export class D1AdvanceTicketRecordRepository implements AdvanceTicketRecordRepository {
  constructor(private readonly database: D1Database) {}

  async insert(record: AdvanceTicketRecord): Promise<void> {
    await this.database
      .prepare("INSERT INTO advance_ticket_record (id, facility_id, purchase_date, usage_date, ticket_type, ticket_count, amount_yen, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(record.id, record.facilityId, record.purchaseDate, record.usageDate, record.ticketType, record.ticketCount, record.amountYen, record.createdAtIso)
      .run();
  }

  async findByFacilityId(facilityId: string): Promise<AdvanceTicketRecord[]> {
    const result = await this.database
      .prepare(`SELECT ${selectColumns} FROM advance_ticket_record WHERE facility_id = ? ORDER BY usage_date ASC, purchase_date ASC, id ASC`)
      .bind(facilityId)
      .all<AdvanceTicketRow>();
    return result.results.map(toRecord);
  }
}
