import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
export type MarketTicketPriceMonthlyTableProps = {
  months: MarketTicketPrice["products"][keyof MarketTicketPrice["products"]]["months"];
};
export function MarketTicketPriceMonthlyTable({
  months,
}: MarketTicketPriceMonthlyTableProps) {
  return (
    <table className="w-full border-collapse text-xs sm:text-sm">
      <caption className="mb-2 text-left text-[#565960]">
        月別の料金表（件数は件、割引は%）
      </caption>
      <thead>
        <tr className="border-b border-slate-200 text-right">
          <th className="whitespace-nowrap p-1 text-left">月</th>
          <th className="p-1">件数</th>
          <th className="p-1">割引あり</th>
          <th className="p-1">中央値</th>
          <th className="p-1">最小</th>
          <th className="p-1">最大</th>
          <th className="p-1">特典付き</th>
        </tr>
      </thead>
      <tbody>
        {months.map((item) => (
          <tr key={item.month} className="border-b border-slate-100 text-right">
            <th className="whitespace-nowrap p-1 text-left font-medium">{item.month}</th>
            <td className="p-1">{item.listCount}</td>
            <td className="p-1">{item.listWithDiscountCount}</td>
            <td className="p-1">{item.discountMedianPercent ?? ""}</td>
            <td className="p-1">{item.discountMinPercent ?? ""}</td>
            <td className="p-1">{item.discountMaxPercent ?? ""}</td>
            <td className="p-1">{item.listWithPerksCount}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
