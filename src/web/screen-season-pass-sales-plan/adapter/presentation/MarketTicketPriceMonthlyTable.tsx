import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
export type MarketTicketPriceMonthlyTableProps = {
  months: MarketTicketPrice["products"][keyof MarketTicketPrice["products"]]["months"];
};
export function MarketTicketPriceMonthlyTable({
  months,
}: MarketTicketPriceMonthlyTableProps) {
  return (
    <div className="min-w-0 max-w-full overflow-x-auto">
      <table className="min-w-max w-full border-collapse text-[11px] sm:text-sm">
        <caption className="mb-2 text-left text-[#565960]">
          月別の料金表（件数は件、割引は%）
        </caption>
        <thead>
          <tr className="border-b border-slate-200 text-right">
            <th className="whitespace-nowrap p-0.5 text-left sm:p-1">月</th>
            <th className="whitespace-nowrap p-0.5 sm:p-1">件数</th>
            <th className="whitespace-nowrap p-0.5 sm:p-1">割引あり</th>
            <th className="whitespace-nowrap p-0.5 sm:p-1">中央値</th>
            <th className="whitespace-nowrap p-0.5 sm:p-1">最小</th>
            <th className="whitespace-nowrap p-0.5 sm:p-1">最大</th>
            <th className="whitespace-nowrap p-0.5 sm:p-1">特典付き</th>
          </tr>
        </thead>
        <tbody>
          {months.map((item) => (
            <tr key={item.month} className="border-b border-slate-100 text-right">
              <th className="whitespace-nowrap p-0.5 text-left font-medium sm:p-1">{item.month}</th>
              <td className="whitespace-nowrap p-0.5 sm:p-1">{item.listCount}</td>
              <td className="whitespace-nowrap p-0.5 sm:p-1">{item.listWithDiscountCount}</td>
              <td className="whitespace-nowrap p-0.5 sm:p-1">{item.discountMedianPercent ?? ""}</td>
              <td className="whitespace-nowrap p-0.5 sm:p-1">{item.discountMinPercent ?? ""}</td>
              <td className="whitespace-nowrap p-0.5 sm:p-1">{item.discountMaxPercent ?? ""}</td>
              <td className="whitespace-nowrap p-0.5 sm:p-1">{item.listWithPerksCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
