import type { MonthlyVisitorAverage } from "../../../../domain/area-visitor-forecast/monthly-visitor-average";

export type VisitorPeakMonthsTableProps = {
  averages: readonly MonthlyVisitorAverage[];
  period: string | null;
};

export function VisitorPeakMonthsTable({
  averages,
  period,
}: VisitorPeakMonthsTableProps) {
  return (
    <div className="min-w-0 text-sm">
      <p className="mb-2 font-semibold">白馬エリアの来場者数（月別の平均、単位: 千人）</p>
      {averages.length === 0 ? (
        <p>来場者数の実績がないため、月別の平均は出せません</p>
      ) : (
        <table className="w-full table-fixed border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-right">
              <th className="p-1 text-left">月</th>
              <th className="p-1">平均（千人）</th>
            </tr>
          </thead>
          <tbody>
            {averages.map((item) => (
              <tr key={item.month} className="border-b border-slate-100 text-right">
                <th className="p-1 text-left font-medium">{item.month}月</th>
                <td className="p-1 tabular-nums">
                  {item.averageThousand.toLocaleString("ja-JP", {
                    minimumFractionDigits: 1,
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-2 text-[#565960]">
        出典: 運営会社が公表する月次の来場者数報告（{period ?? "期間は不明"}、資料の名前は出していません）。確認日は 2026-12-30（原本と照合）
      </p>
    </div>
  );
}
