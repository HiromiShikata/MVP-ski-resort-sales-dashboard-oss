import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";

const labels: Record<string, string> = {
  last_season_same_month: "前シーズンの同じ月",
  visitors_only: "来場者数の伸びだけ",
  visitors_with_external_data: "訪日客・宿泊・降雪を含む予測",
};
const methods = Object.keys(labels);
const numberText = (value: number): string => value.toLocaleString("ja-JP");

export function AccuracySection({ data }: { data: AreaVisitorForecast }) {
  const accuracy = data.accuracy.filter((row) => methods.includes(row.method));
  const backtests = data.backtestTotals.filter((row) =>
    methods.includes(row.method),
  );
  return (
    <section className="rounded-lg border border-[#BDBFC3] bg-white p-4 shadow-sm">
      <h3 className="mb-3 font-serif text-base font-bold">予測精度</h3>
      <div className="grid gap-4">
        <div className="min-w-0">
          <table className="w-full border-collapse text-sm">
            <caption className="mb-2 text-left text-[#565960]">
              平均誤差率（%）。小さいほど実績に近い
            </caption>
            <thead>
              <tr className="border-b border-slate-200 text-left">
                <th className="p-1">方法</th>
                <th className="p-1">対象月</th>
                <th className="p-1 text-right">直近4季</th>
                <th className="p-1 text-right">全期間</th>
                <th className="p-1 text-right">季数</th>
              </tr>
            </thead>
            <tbody>
              {accuracy.map((row) => (
                <tr
                  key={`${row.method}-${row.month}`}
                  className="border-b border-slate-100"
                >
                  <th className="p-1 text-left font-medium">
                    {labels[row.method]}
                  </th>
                  <td className="p-1">
                    {row.month === "total" ? "合計" : `${row.month}月`}
                  </td>
                  <td className="p-1 text-right">
                    {numberText(row.meanAbsoluteErrorPercentRecent4)}%
                  </td>
                  <td className="p-1 text-right">
                    {numberText(row.meanAbsoluteErrorPercentAll)}%
                  </td>
                  <td className="p-1 text-right">{numberText(row.seasonCountAll)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="min-w-0">
          <table className="w-full border-collapse text-sm">
            <caption className="mb-2 text-left text-[#565960]">
              過去シーズンの当てはめ（来場者数は千人、誤差は%）
            </caption>
            <thead>
              <tr className="border-b border-slate-200 text-left">
                <th className="p-1">シーズン</th>
                <th className="p-1">方法</th>
                <th className="p-1 text-right">予測</th>
                <th className="p-1 text-right">実績</th>
                <th className="p-1 text-right">誤差</th>
              </tr>
            </thead>
            <tbody>
              {backtests.map((row) => (
                <tr
                  key={`${row.method}-${row.season}`}
                  className="border-b border-slate-100"
                >
                  <th className="whitespace-nowrap p-1 text-left font-medium">{row.season}</th>
                  <td className="p-1">{labels[row.method]}</td>
                  <td className="p-1 text-right">{numberText(row.predictedThousand)}</td>
                  <td className="p-1 text-right">{numberText(row.actualThousand)}</td>
                  <td className="p-1 text-right">{numberText(row.errorPercent)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
