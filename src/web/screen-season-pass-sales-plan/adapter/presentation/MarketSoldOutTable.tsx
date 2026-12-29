import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
export type MarketSoldOutTableProps = { soldOut: MarketTicketPrice["soldOut"] };
export function MarketSoldOutTable({ soldOut }: MarketSoldOutTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[620px] text-sm">
        <thead>
          <tr>
            <th>上限</th>
            <th>発表件数</th>
            <th>7日以内</th>
            <th>最短日数</th>
            <th>最長日数</th>
          </tr>
        </thead>
        <tbody>
          {[true, false].map((published) => {
            const row = soldOut.find(
              (item) => item.limitPublished === published,
            );
            return (
              <tr key={String(published)}>
                <th>{published ? "上限を公表" : "上限を非公表"}</th>
                <td>{row?.announcementCount ?? ""}</td>
                <td>{row?.soldOutWithin7DaysCount ?? ""}</td>
                <td>{row?.daysMin ?? ""}</td>
                <td>{row?.daysMax ?? ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
