export type TicketType = "season_pass" | "advance_ticket";
export type TicketTierSalesRecord = {
  id: string;
  facilityId: string;
  ticketType: string;
  season: string;
  tierName: string;
  saleDate: string;
  priceYen: number;
  perks: string;
  ticketCount: number;
  quantityLimit: number | null;
  createdAt: string;
};
export interface TicketTierSalesRecordRepository {
  findByFacilityId(facilityId: string): Promise<TicketTierSalesRecord[]>;
  upsertAll(records: TicketTierSalesRecord[]): Promise<void>;
}
