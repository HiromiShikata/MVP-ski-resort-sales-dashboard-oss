import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
export type MarketTicketPriceMonthlyTableProps = {
  months: MarketTicketPrice["products"][keyof MarketTicketPrice["products"]]["months"];
};
export function MarketTicketPriceMonthlyTable({
  months,
}: MarketTicketPriceMonthlyTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[700px] text-sm">
        <thead>
          <tr>
            <th>月</th>
            <th>件数</th>
            <th>割引あり</th>
            <th>割引中央値</th>
            <th>最小</th>
            <th>最大</th>
            <th>特典付き</th>
          </tr>
        </thead>
        <tbody>
          {months.map((item) => (
            <tr key={item.month}>
              <th>{item.month}</th>
              <td>{item.listCount}</td>
              <td>{item.listWithDiscountCount}</td>
              <td>{item.discountMedianPercent ?? ""}</td>
              <td>{item.discountMinPercent ?? ""}</td>
              <td>{item.discountMaxPercent ?? ""}</td>
              <td>{item.listWithPerksCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
