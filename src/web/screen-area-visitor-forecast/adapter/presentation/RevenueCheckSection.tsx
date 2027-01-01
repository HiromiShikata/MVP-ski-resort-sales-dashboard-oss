import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import {
  summarizeRevenueGrowthCheck,
  type RevenueGrowthCheckRow,
} from "../../../../domain/area-visitor-forecast/revenue-growth-check";

const percent = (value: number | null): string =>
  value === null ? "—" : `${value.toFixed(1)}%`;

const fiscalYearLabel = (fiscalYear: string): string => {
  const [year, month] = fiscalYear.split("-");
  return `${year}年${Number(month)}月期`;
};

const growthColumns: {
  key: keyof Pick<
    RevenueGrowthCheckRow,
    | "preseasonGrowthPercent"
    | "visitorsGrowthPercent"
    | "sameAsLastYearGrowthPercent"
    | "actualGrowthPercent"
  >;
  label: string;
}[] = [
  { key: "preseasonGrowthPercent", label: "事前の予測" },
  { key: "visitorsGrowthPercent", label: "来場者数の実績から" },
  { key: "sameAsLastYearGrowthPercent", label: "前年と同じ伸び" },
  { key: "actualGrowthPercent", label: "実際の売上" },
];

export function RevenueCheckSection({ data }: { data: AreaVisitorForecast }) {
  const summary = summarizeRevenueGrowthCheck(data.revenueCheck.rows);
  return (
    <section className="rounded-lg border border-[#BDBFC3] bg-white p-4 shadow-sm">
      <h3 className="mb-3 font-serif text-base font-bold">売上確認</h3>
      <div className="min-w-0">
        <table className="w-full table-fixed border-collapse text-sm">
          <caption className="mb-2 text-left text-xs text-[#565960]">
            3社の売上を合計した前年比（％）
          </caption>
          <thead>
            <tr className="border-b border-slate-200 text-left">
              <th className="w-28 p-2 md:w-1/5">決算年度</th>
              {growthColumns.map((column) => (
                <th key={column.key} className="p-2 text-right align-bottom">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {summary.rows.map((row) => (
              <tr key={row.fiscalYear} className="border-b border-slate-100">
                <th className="whitespace-nowrap p-2 text-left font-medium">
                  {fiscalYearLabel(row.fiscalYear)}
                </th>
                {growthColumns.map((column) => (
                  <td key={column.key} className="p-2 text-right tabular-nums">
                    {percent(row[column.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm">
        {summary.preseasonMissedYears.length === 0
          ? "事前の予測が「前年と同じ伸び」より外れた年はありません"
          : `事前の予測が「前年と同じ伸び」より外れたのは、${summary.preseasonMissedYears
              .map(
                (year) =>
                  `${fiscalYearLabel(year.fiscalYear)}（事前の予測との差 ${year.preseasonErrorPoint.toFixed(1)} ポイント、前年と同じ伸びとの差 ${year.sameAsLastYearErrorPoint.toFixed(1)} ポイント）`,
              )
              .join("と")}の ${summary.preseasonMissedYears.length} 年です`}
      </p>
      {summary.comparison === null ? null : (
        <div className="mt-4">
          <table className="w-full border-collapse text-sm">
            <caption className="mb-2 text-left text-xs text-[#565960]">
              {`差の平均（ポイント）：${fiscalYearLabel(summary.comparison.fromFiscalYear)}〜${fiscalYearLabel(summary.comparison.toFiscalYear)} ${summary.comparison.yearCount}年`}
            </caption>
            <tbody>
              <tr className="border-b border-slate-100">
                <th className="p-2 text-left font-medium">事前の予測</th>
                <td className="p-2 text-right text-xl font-bold tabular-nums">
                  {summary.comparison.meanAbsoluteDifferencePoint.preseason.toLocaleString("ja-JP")}
                </td>
              </tr>
              <tr className="border-b border-slate-100">
                <th className="p-2 text-left font-medium">来場者数の実績から</th>
                <td className="p-2 text-right text-xl font-bold tabular-nums">
                  {summary.comparison.meanAbsoluteDifferencePoint.visitors.toLocaleString("ja-JP")}
                </td>
              </tr>
              <tr className="border-b border-slate-100">
                <th className="p-2 text-left font-medium">前年と同じ伸び</th>
                <td className="p-2 text-right text-xl font-bold tabular-nums">
                  {summary.comparison.meanAbsoluteDifferencePoint.sameAsLastYear.toLocaleString("ja-JP")}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
