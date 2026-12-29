import type { TicketTierSalesRecord } from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-record";
export type TicketTierSalesRecordTableProps = {
  records: readonly TicketTierSalesRecord[];
};
export function TicketTierSalesRecordTable({
  records,
}: TicketTierSalesRecordTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[900px] text-sm">
        <thead>
          <tr>
            <th>券の種類</th>
            <th>シーズン</th>
            <th>段階</th>
            <th>販売日</th>
            <th>価格</th>
            <th>特典</th>
            <th>販売枚数</th>
            <th>販売数の上限</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id}>
              <td>
                {record.ticketType === "season_pass"
                  ? "シーズン券"
                  : "前売り券"}
              </td>
              <td>{record.season}</td>
              <td>{record.tierName}</td>
              <td>{record.saleDate}</td>
              <td>{record.priceYen}</td>
              <td>{record.perks}</td>
              <td>{record.ticketCount}</td>
              <td>{record.quantityLimit ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
