import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../../components/ui/card";
import {
  formatMonthDay,
  formatWeekday,
  formatSnowDepth,
  type SalesSummary,
  type SalesWeatherRow,
} from "../../domain/sales-weather-rows";
import {
  formatTemperature,
  WeatherIcon,
  weatherLabel,
} from "./weather-presentation";
import { RegistrationGuidance } from "../../../components/registration-guidance/RegistrationGuidance";

type Granularity = "daily" | "weekly";

const granularityOptions: readonly { key: Granularity; label: string }[] = [
  { key: "daily", label: "日別" },
  { key: "weekly", label: "週別" },
];

const numberFormatter = new Intl.NumberFormat("ja-JP");

function KpiCard({
  label,
  value,
  unit,
  note,
}: {
  label: string;
  value: string;
  unit: string;
  note?: string;
}) {
  return (
    <div className="rounded-lg bg-[#F6F7F9] p-3">
      <p className="text-xs text-[#565960]">{label}</p>
      <p className="text-2xl font-bold text-[#1B2A41]">
        {value} <span className="text-sm">{unit}</span>
      </p>
      {note ? <p className="mt-1 text-xs text-[#565960]">{note}</p> : null}
    </div>
  );
}

function WeatherTick({
  x,
  y,
  payload,
  rowsByKey,
}: {
  x?: number;
  y?: number;
  payload?: { value?: string };
  rowsByKey: ReadonlyMap<string, SalesWeatherRow>;
}) {
  const row = payload?.value ? rowsByKey.get(payload.value) : undefined;
  if (!row || x === undefined || y === undefined) return null;
  return (
    <g transform={`translate(${x},${y})`}>
      <WeatherIcon weather={row.weather} size={18} x={-9} y={6} />
      <text y={40} textAnchor="middle" fontSize={12} fill="#1B2A41">
        {weatherLabel(row.weather)}
      </text>
      <text y={56} textAnchor="middle" fontSize={11} fill="#565960">
        {`${formatTemperature(row.temperatureMaxCelsius)}/${formatTemperature(row.temperatureMinCelsius)}`}
      </text>
      <text y={72} textAnchor="middle" fontSize={11} fill="#565960">
        {formatSnowDepth(row.snowDepthCentimeters)}
      </text>
      <text y={88} textAnchor="middle" fontSize={11} fill="#565960">
        {row.label}
      </text>
    </g>
  );
}

type DailySalesWeatherViewProps = {
  facilityName: string;
  periodDays: number;
  granularity: Granularity;
  onGranularityChange: (granularity: Granularity) => void;
  weatherSourceLabel: string;
  dailyRows: SalesWeatherRow[];
  chartRows: SalesWeatherRow[];
  summary: SalesSummary;
  registrationAction?: { label: string; onClick: () => void } | null;
  isLoading?: boolean;
  hasLoadError?: boolean;
  showGuidance?: boolean;
  guidanceMessage?: string;
};

export function DailySalesWeatherView({
  facilityName,
  periodDays,
  granularity,
  onGranularityChange,
  weatherSourceLabel,
  dailyRows,
  chartRows,
  summary,
  registrationAction = null,
  isLoading = false,
  hasLoadError = false,
  showGuidance = false,
  guidanceMessage = "",
}: DailySalesWeatherViewProps) {
  const rowsByKey = new Map(chartRows.map((row) => [row.key, row]));
  const bestChartKey =
    chartRows.reduce<SalesWeatherRow | null>(
      (best, row) =>
        row.salesTenThousandYen !== null &&
        (best === null ||
          (best.salesTenThousandYen ?? 0) < row.salesTenThousandYen)
          ? row
          : best,
      null,
    )?.key ?? null;
  const firstRow = dailyRows[0];
  const lastRow = dailyRows[dailyRows.length - 1];
  const rangeLabel =
    firstRow && lastRow
      ? `${formatMonthDay(firstRow.startDate)}〜${formatMonthDay(lastRow.endDate)}`
      : "";
  const bestRow = summary.bestRow;
  const chartMinWidth = Math.max(chartRows.length * 64, 480);

  return (
    <Card className="min-w-0 overflow-hidden border-[#BDBFC3] bg-white text-[#1B2A41]">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-4">
            <CardTitle className="font-serif text-lg font-bold">
              {facilityName} ／ 直近{periodDays}日{" "}
              {granularity === "daily" ? "日別" : "週別"}売上と天気
            </CardTitle>
            <span className="text-sm text-[#565960]">{rangeLabel}・万円</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded bg-[#E9EFF8] px-2 py-0.5 text-[11px] text-[#2F5E9E]">
              {weatherSourceLabel}
            </span>
            <div role="group" aria-label="集計の単位" className="flex shrink-0 gap-2">
              {granularityOptions.map((option) => {
                const active = option.key === granularity;
                return (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onGranularityChange(option.key)}
                    className={`whitespace-nowrap rounded-full border px-4 py-1 text-sm ${
                      active
                        ? "border-[#2F5E9E] bg-[#2F5E9E] text-white"
                        : "border-[#BDBFC3] bg-white text-[#1B2A41]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {showGuidance && !isLoading && !hasLoadError ? (
          <RegistrationGuidance
            message={guidanceMessage}
            action={registrationAction}
          />
        ) : null}
        <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard
            label="期間の売上合計"
            value={
              summary.totalTenThousandYen === null
                ? "—"
                : numberFormatter.format(summary.totalTenThousandYen)
            }
            unit="万円"
          />
          <KpiCard
            label="1日あたりの平均"
            value={
              summary.dailyAverageTenThousandYen === null
                ? "—"
                : numberFormatter.format(summary.dailyAverageTenThousandYen)
            }
            unit="万円"
          />
          <KpiCard
            label="売上が最も多い日"
            value={
              bestRow?.salesTenThousandYen === null || !bestRow
                ? "—"
                : numberFormatter.format(bestRow.salesTenThousandYen)
            }
            unit="万円"
            note={
              bestRow
                ? `${formatMonthDay(bestRow.startDate)}（${formatWeekday(bestRow.startDate)}）・${weatherLabel(bestRow.weather)}`
                : undefined
            }
          />
        </div>
        {chartRows.length === 0 ? (
          <p className="text-sm text-[#565960]">表示できる期間がありません。</p>
        ) : (
          <div className="overflow-x-auto">
            <div style={{ minWidth: chartMinWidth }} className="h-[380px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartRows}
                  margin={{ top: 24, right: 8, bottom: 8, left: 8 }}
                >
                  <CartesianGrid vertical={false} stroke="#E4E5E7" />
                  <XAxis
                    dataKey="key"
                    interval={0}
                    height={100}
                    tickLine={false}
                    axisLine={{ stroke: "#BDBFC3" }}
                    tick={(props: {
                      x?: number;
                      y?: number;
                      payload?: { value?: string };
                    }) => <WeatherTick {...props} rowsByKey={rowsByKey} />}
                  />
                  <YAxis hide />
                  <Tooltip
                    cursor={{ fill: "#E9EFF8" }}
                    labelFormatter={(key) =>
                      rowsByKey.get(String(key))?.label ?? String(key)
                    }
                    formatter={(value) => [
                      value === null
                        ? "—"
                        : `${numberFormatter.format(Number(value))}万円`,
                      "売上",
                    ]}
                  />
                  <Bar
                    dataKey="salesTenThousandYen"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  >
                    {chartRows.map((row) => (
                      <Cell
                        key={row.key}
                        fill={row.key === bestChartKey ? "#F2C46D" : "#2F5E9E"}
                      />
                    ))}
                    <LabelList
                      dataKey="salesTenThousandYen"
                      position="top"
                      fontSize={12}
                      fill="#1B2A41"
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
        <ul className="mt-3 grid gap-1 text-sm text-[#1B2A41]">
          {chartRows
            .filter((row) => granularity === "weekly" || row.weather !== null)
            .map((row) => (
              <li key={row.key} className="break-words">
                <span className="mr-2 font-medium">{row.label}</span>
                {granularity === "weekly" ? (
                  <>
                    {weatherLabel(row.weather)}
                    {row.weather !== null ? (
                      <span className="ml-1 text-xs text-[#565960]">最多</span>
                    ) : null}
                  </>
                ) : (
                  row.weather
                )}
              </li>
            ))}
          {granularity === "weekly"
            ? dailyRows
                .filter((row) => row.weather !== null)
                .map((row) => (
                  <li key={`daily-weather-${row.key}`} className="break-words">
                    <span className="mr-2 font-medium">{row.label}</span>
                    {row.weather}
                  </li>
                ))
            : null}
        </ul>
        <p className="mt-2 text-xs text-[#565960]">
          棒グラフの下は 天気・最高/最低気温・積雪・
          {granularity === "daily" ? "日付" : "期間"} の順です。
        </p>
        {bestRow ? (
          <p className="mt-4 text-sm text-[#565960]">
            {formatWeekday(bestRow.startDate)}（
            {formatMonthDay(bestRow.startDate)}）は積雪
            {formatSnowDepth(bestRow.snowDepthCentimeters)}・
            {weatherLabel(bestRow.weather)}で
            {bestRow.salesTenThousandYen === null
              ? "—"
              : numberFormatter.format(bestRow.salesTenThousandYen)}
            万円のピーク。
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
