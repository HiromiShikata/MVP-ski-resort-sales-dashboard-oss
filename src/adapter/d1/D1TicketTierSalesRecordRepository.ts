import type {
  TicketTierSalesRecord,
  TicketTierSalesRecordRepository,
} from "../../domain/ticket-tier-sales-record/ticket-tier-sales-record";

type Row = {
  id: string;
  facility_id: string;
  ticket_type: "season_pass" | "advance_ticket";
  season: string;
  tier_name: string;
  sale_date: string;
  price_yen: number;
  perks: string;
  ticket_count: number;
  quantity_limit: number | null;
  created_at: string;
};

export class D1TicketTierSalesRecordRepository
  implements TicketTierSalesRecordRepository
{
  constructor(private readonly database: D1Database) {}

  async findByFacilityId(
    facilityId: string,
  ): Promise<TicketTierSalesRecord[]> {
    const selectSql = [
      "SELECT id, facility_id, ticket_type, season, tier_name, sale_date,",
      "price_yen, perks, ticket_count, quantity_limit, created_at",
      "FROM ticket_tier_sales_record WHERE facility_id = ?",
      "ORDER BY sale_date ASC, tier_name ASC",
    ].join(" ");
    const result = await this.database
      .prepare(selectSql)
      .bind(facilityId)
      .all<Row>();

    return result.results.map((row) => ({
      id: row.id,
      facilityId: row.facility_id,
      ticketType: row.ticket_type,
      season: row.season,
      tierName: row.tier_name,
      saleDate: row.sale_date,
      priceYen: row.price_yen,
      perks: row.perks,
      ticketCount: row.ticket_count,
      quantityLimit: row.quantity_limit,
      createdAt: row.created_at,
    }));
  }

  async upsertAll(records: TicketTierSalesRecord[]): Promise<void> {
    const insertSql = [
      "INSERT INTO ticket_tier_sales_record (id, facility_id, ticket_type, season,",
      "tier_name, sale_date, price_yen, perks, ticket_count, quantity_limit, created_at)",
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      "ON CONFLICT(facility_id, ticket_type, season, tier_name, sale_date)",
      "DO UPDATE SET price_yen=excluded.price_yen, perks=excluded.perks,",
      "ticket_count=excluded.ticket_count, quantity_limit=excluded.quantity_limit,",
      "created_at=excluded.created_at",
    ].join(" ");
    const statement = this.database.prepare(insertSql);

    await this.database.batch(
      records.map((record) =>
        statement.bind(
          record.id,
          record.facilityId,
          record.ticketType,
          record.season,
          record.tierName,
          record.saleDate,
          record.priceYen,
          record.perks,
          record.ticketCount,
          record.quantityLimit,
          record.createdAt,
        ),
      ),
    );
  }
}
