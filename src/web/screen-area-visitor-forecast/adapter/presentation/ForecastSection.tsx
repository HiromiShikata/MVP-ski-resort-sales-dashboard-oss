import { keepLegendOrder } from "../../../lib/chart-legend";
import {
  Area,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";

const colors = [
  "#9CA3AF",
  "#D97706",
  "#059669",
  "#DC2626",
  "#7C3AED",
  "#0891B2",
  "#65A30D",
  "#DB2777",
  "#92400E",
  "#4B5563",
];
const months = [12, 1, 2, 3];
const numberText = (value: number | null): string =>
  value === null ? "" : value.toLocaleString("ja-JP");
const monthText = (month: number | "total"): string =>
  month === "total" ? "合計" : `${month}月`;

export function ForecastSection({ data }: { data: AreaVisitorForecast }) {
  const forecastMonths = data.forecast.months.filter(
    (item) => typeof item.month === "number" && months.includes(item.month),
  );
  const chartData = [
    ...months.map((month) => {
      const forecast = forecastMonths.find((item) => item.month === month);
      return {
        month: `${month}月`,
        low: forecast?.lowThousand,
        band: forecast
          ? forecast.highThousand - forecast.lowThousand
          : undefined,
        mean: forecast?.meanThousand,
        ...Object.fromEntries(
          data.history.map((season) => [
            season.season,
            season.months.find((item) => item.month === month)
              ?.visitorsThousand,
          ]),
        ),
      };
    }),
  ];
  // The y-axis ends at the largest plotted line value, so the forecast band (stacked above the mean) does not set the scale.
  const plottedValues = [
    ...forecastMonths.map((item) => item.meanThousand),
    ...data.history.flatMap((season) =>
      season.months
        .filter((item) => months.includes(item.month))
        .map((item) => item.visitorsThousand),
    ),
  ];
  const plottedMax = Math.ceil(Math.max(0, ...plottedValues) / 10) * 10;

  return (
    <section className="rounded-lg border border-[#BDBFC3] bg-white p-4 shadow-xs">
      <h3 className="mb-3 font-serif text-base font-bold">
        予測 {data.forecast.season}
      </h3>
      <p className="mb-2 text-sm text-[#565960]">
        月別の来場者数（単位: 千人）。12月から3月の4か月を表示
      </p>
      <div className="h-80 w-full" aria-label="月別来場者数予測チャート">
        <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid
            stroke="#BDBFC3"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis dataKey="month" tick={{ fill: "#565960", fontSize: 12 }} />
          <YAxis
            allowDataOverflow
            domain={[0, plottedMax]}
            tick={{ fill: "#565960", fontSize: 12 }}
            width={56}
          />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} itemSorter={keepLegendOrder} />
          <Area
            dataKey="low"
            name="予測下限"
            legendType="none"
            stackId="forecast-band"
            stroke="none"
            fill="transparent"
            isAnimationActive={false}
          />
          <Area
            dataKey="band"
            name="予測範囲"
            legendType="none"
            stackId="forecast-band"
            stroke="none"
            fill="#E9EFF8"
            isAnimationActive={false}
          />
          <Line
            dataKey="mean"
            name="予測平均"
            stroke="#2F5E9E"
            strokeWidth={3}
            dot={{ r: 4 }}
            isAnimationActive={false}
          />
          {data.history.map((season, index) => (
            <Line
              key={season.season}
              dataKey={season.season}
              name={season.season}
              stroke={colors[index % colors.length]}
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3">
        <table className="w-full border-collapse text-sm">
          <caption className="mb-2 text-left text-[#565960]">
            来場者数（単位: 千人）。実績は観測後に入ります
          </caption>
          <thead>
            <tr className="border-b border-slate-200 text-right">
              <th className="p-1 text-left">月</th>
              <th className="p-1 text-right">予測</th>
              <th className="p-1 text-right">下限</th>
              <th className="p-1 text-right">上限</th>
              <th className="p-1 text-right">実績</th>
            </tr>
          </thead>
          <tbody>
            {data.forecast.months.map((month) => (
              <tr
                key={String(month.month)}
                className="border-b border-slate-100"
              >
                <th className="p-1 text-left font-medium">
                  {monthText(month.month)}
                </th>
                <td className="p-1 text-right">{numberText(month.meanThousand)}</td>
                <td className="p-1 text-right">{numberText(month.lowThousand)}</td>
                <td className="p-1 text-right">{numberText(month.highThousand)}</td>
                <td className="p-1 text-right">{numberText(month.actualThousand)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
