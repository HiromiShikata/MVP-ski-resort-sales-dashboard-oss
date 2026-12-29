import type {
  TicketTierSalesRecord,
  TicketTierSalesRecordRepository,
} from "../../domain/ticket-tier-sales-record/ticket-tier-sales-record";

export class InMemoryTicketTierSalesRecordRepository
  implements TicketTierSalesRecordRepository
{
  private records = new Map<string, TicketTierSalesRecord>();

  async findByFacilityId(
    facilityId: string,
  ): Promise<TicketTierSalesRecord[]> {
    return [...this.records.values()].filter(
      (record) => record.facilityId === facilityId,
    );
  }

  async upsertAll(records: TicketTierSalesRecord[]): Promise<void> {
    records.forEach((record) =>
      this.records.set(
        `${record.facilityId}|${record.ticketType}|${record.season}|${record.tierName}|${record.saleDate}`,
        record,
      ),
    );
  }
}
