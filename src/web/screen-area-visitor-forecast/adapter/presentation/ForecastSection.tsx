import {
  Area,
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";

const colors = [
  "#2F5E9E",
  "#6B7280",
  "#0F766E",
  "#B45309",
  "#7C3AED",
  "#BE123C",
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
    (() => {
      const total = data.forecast.months.find((item) => item.month === "total");
      return {
        month: "合計",
        low: total?.lowThousand,
        band: total ? total.highThousand - total.lowThousand : undefined,
        mean: total?.meanThousand,
        ...Object.fromEntries(
          data.history.map((season) => [season.season, season.totalThousand]),
        ),
      };
    })(),
  ];

  return (
    <section className="rounded-lg border border-[#BDBFC3] bg-white p-4 shadow-sm">
      <h3 className="mb-3 font-serif text-base font-bold">
        予測 {data.forecast.season}
      </h3>
      <div className="overflow-x-auto" aria-label="月別来場者数予測チャート">
        <LineChart width={760} height={260} data={chartData}>
          <CartesianGrid
            stroke="#BDBFC3"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis dataKey="month" tick={{ fill: "#565960", fontSize: 12 }} />
          <YAxis tick={{ fill: "#565960", fontSize: 12 }} width={48} />
          <Tooltip />
          <Area
            dataKey="low"
            name="予測下限"
            stackId="forecast-band"
            stroke="none"
            fill="transparent"
            isAnimationActive={false}
          />
          <Area
            dataKey="band"
            name="予測範囲"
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
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="min-w-[34rem] w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left">
              <th className="p-2">月</th>
              <th className="p-2">予測</th>
              <th className="p-2">下限</th>
              <th className="p-2">上限</th>
              <th className="p-2">実績</th>
            </tr>
          </thead>
          <tbody>
            {data.forecast.months.map((month) => (
              <tr
                key={String(month.month)}
                className="border-b border-slate-100"
              >
                <th className="p-2 text-left font-medium">
                  {monthText(month.month)}
                </th>
                <td className="p-2">{numberText(month.meanThousand)}</td>
                <td className="p-2">{numberText(month.lowThousand)}</td>
                <td className="p-2">{numberText(month.highThousand)}</td>
                <td className="p-2">{numberText(month.actualThousand)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
