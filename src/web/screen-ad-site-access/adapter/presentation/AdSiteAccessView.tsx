import { keepLegendOrder } from "../../../lib/chart-legend";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ComponentProps } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../../components/ui/card";
import {
  adChannels,
  type AdChannelId,
  type ChannelFilter,
  type ChannelRow,
} from "../../domain/ad-site-access-data";
import { RegistrationGuidance } from "../../../components/registration-guidance/RegistrationGuidance";
import { isolatedPointDot } from "../../../lib/chart-isolated-point";

const channelColors: Record<AdChannelId, string> = {
  google: "#2F5E9E",
  yahoo: "#1B2A41",
  meta: "#6F8FBF",
  line: "#A9BEDC",
  flyer: "#BDBFC3",
};

const filterOptions: readonly { id: ChannelFilter; name: string }[] = [
  { id: "all", name: "全チャネル" },
  ...adChannels.map(({ id, name }) => ({ id, name })),
];

const numberFormat = new Intl.NumberFormat("ja-JP");

function formatYen(value: number | null): string {
  return value === null ? "—" : `¥${numberFormat.format(value)}`;
}

function formatManYen(value: number | null): string {
  return value === null
    ? "—"
    : `${numberFormat.format(Math.round(value / 1000) / 10)}万円`;
}

function formatNumber(value: number | null): string {
  return value === null ? "—" : numberFormat.format(value);
}

const principles = [
  {
    title: "01 相関（関係がありそう）",
    body: "広告費・流入・前売りを同じ週で並べる",
  },
  {
    title: "02 実施・非実施の比較",
    body: "広告を出した週と出さない週を比べる",
  },
  { title: "03 因果は断定しない", body: "厳密な効果測定は専門手法で別途検討" },
];

export type AdSiteAccessChartData = {
  label: string;
  sessions: number | null;
  advanceTicketSales: number | null;
} & Record<AdChannelId, number | null>;

type AdSiteAccessViewProps = {
  lowestCostPerPurchase?: number | null;
  channelFilter: ChannelFilter;
  chartData: AdSiteAccessChartData[];
  onChannelFilterChange: (filter: ChannelFilter) => void;
  rows: ChannelRow[];
  salesLabel: string;
  sessionsLabel: string;
  totalSpend: number | null;
  visibleChannels: readonly { id: AdChannelId; name: string }[];
  guidance?: { message: string; action: { label: string; onClick: () => void } | null } | null;
};

export function AdSiteAccessView({
  lowestCostPerPurchase = null,
  channelFilter,
  chartData,
  onChannelFilterChange,
  rows,
  salesLabel,
  sessionsLabel,
  totalSpend,
  visibleChannels,
  guidance = null,
}: AdSiteAccessViewProps) {
  return (
    <div className="flex min-w-0 flex-col gap-5 text-[#1B2A41]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-xl font-semibold">
          広告・サイトアクセスと売上
        </h1>
        <div
          role="group"
          aria-label="チャネルの絞り込み"
          className="flex flex-wrap gap-2"
        >
          {filterOptions.map((option) => {
            const active = option.id === channelFilter;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChannelFilterChange(option.id)}
                className={`rounded-full border px-3 py-1 text-sm ${
                  active
                    ? "border-[#2F5E9E] bg-[#2F5E9E] text-white"
                    : "border-[#BDBFC3] bg-white text-[#1B2A41] hover:bg-[#F6F7F9]"
                }`}
              >
                {option.name}
              </button>
            );
          })}
        </div>
      </div>
      {guidance ? (
        <RegistrationGuidance
          message={guidance.message}
          action={guidance.action}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {principles.map((principle) => (
          <Card
            key={principle.title}
            className="min-w-0 overflow-hidden border-[#BDBFC3] bg-white p-4"
          >
            <p className="text-xs text-[#565960]">{principle.title}</p>
            <p className="mt-1 text-sm">{principle.body}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="min-w-0 overflow-hidden border-[#BDBFC3] bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base">
              広告費（万円・週別）
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                >
                  <CartesianGrid
                    stroke="#BDBFC3"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#565960", fontSize: 12 }}
                    stroke="#BDBFC3"
                  />
                  <YAxis
                    tick={{ fill: "#565960", fontSize: 12 }}
                    stroke="#BDBFC3"
                    width={40}
                  />
                  <Tooltip
                    formatter={(value: unknown) =>
                      typeof value === "number" ? `${value}万円` : "—"
                    }
                  />
                  <Legend itemSorter={keepLegendOrder} wrapperStyle={{ fontSize: 12, color: "#565960" }} />
                  {visibleChannels.map(({ id, name }) => (
                    <Bar
                      key={id}
                      dataKey={id}
                      name={name}
                      stackId="spend"
                      fill={channelColors[id]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 text-sm">
              合計{" "}
              <span className="rounded bg-[#F2C46D]/40 px-1 font-semibold">
                {formatManYen(totalSpend)}
              </span>
            </p>
          </CardContent>
        </Card>

        <Card className="min-w-0 overflow-hidden border-[#BDBFC3] bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base">
              サイト訪問と前売り購入（週別）
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                >
                  <CartesianGrid
                    stroke="#BDBFC3"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#565960", fontSize: 12 }}
                    stroke="#BDBFC3"
                  />
                  <YAxis
                    yAxisId="sessions"
                    axisLine={chartData.some((point) => point.sessions !== null || point.advanceTicketSales !== null)}
                    tick={{ fill: "#565960", fontSize: 12 }}
                    stroke="#BDBFC3"
                    width={48}
                  />
                  <YAxis
                    yAxisId="sales"
                    orientation="right"
                    axisLine={chartData.some((point) => point.sessions !== null || point.advanceTicketSales !== null)}
                    tick={{ fill: "#565960", fontSize: 12 }}
                    stroke="#BDBFC3"
                    width={40}
                  />
                  <Tooltip
                    formatter={(value: unknown) =>
                      typeof value === "number"
                        ? numberFormat.format(value)
                        : "—"
                    }
                  />
                  <Legend itemSorter={keepLegendOrder} wrapperStyle={{ fontSize: 12, color: "#565960" }} />
                  <Line
                    yAxisId="sessions"
                    type="monotone"
                    dataKey="sessions"
                    name={sessionsLabel}
                    stroke="#2F5E9E"
                    strokeWidth={2.5}
                    dot={isolatedPointDot(chartData, "sessions", "#2F5E9E") as NonNullable<ComponentProps<typeof Line>["dot"]>}
                  />
                  <Line
                    yAxisId="sales"
                    type="monotone"
                    dataKey="advanceTicketSales"
                    name={salesLabel}
                    stroke="#565960"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={isolatedPointDot(chartData, "advanceTicketSales", "#565960") as NonNullable<ComponentProps<typeof Line>["dot"]>}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 text-xs text-[#565960]">
              左軸：サイト訪問（セッション）／右軸：前売り購入（前売り券入力の枚数）
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="min-w-0 overflow-hidden border-[#BDBFC3] bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="font-serif text-base">
            チャネル別の成果（期間合計）
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-b border-[#BDBFC3] text-left text-xs text-[#565960]">
                <th className="py-2 pr-3 font-medium">チャネル</th>
                <th className="py-2 pr-3 text-right font-medium">費用</th>
                <th className="py-2 pr-3 text-right font-medium">表示回数</th>
                <th className="py-2 pr-3 text-right font-medium">クリック</th>
                <th className="py-2 pr-3 text-right font-medium">サイト訪問</th>
                <th className="py-2 pr-3 text-right font-medium">前売り購入</th>
                <th className="py-2 pr-3 text-right font-medium">
                  購入1件あたり費用
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const lowest =
                  rows.length > 1 &&
                  row.costPerPurchase !== null &&
                  row.costPerPurchase === lowestCostPerPurchase;
                return (
                  <tr
                    key={row.channelId}
                    className="border-b border-[#BDBFC3]/60 last:border-b-0"
                  >
                    <td className="py-2 pr-3">
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="inline-block h-2.5 w-2.5 rounded-sm"
                          style={{
                            backgroundColor: channelColors[row.channelId],
                          }}
                        />
                        {row.channelName}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formatYen(row.cost)}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formatNumber(row.impressions)}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formatNumber(row.clicks)}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formatNumber(row.siteVisits)}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formatNumber(row.advancePurchases)}
                    </td>
                    <td
                      className={`py-2 pr-3 text-right tabular-nums ${lowest ? "font-bold text-[#2F5E9E]" : ""}`}
                    >
                      {row.costPerPurchase === null
                        ? "—"
                        : formatYen(row.costPerPurchase)}
                      {lowest ? (
                        <span className="ml-2 rounded bg-[#F2C46D] px-1.5 py-0.5 text-xs text-[#1B2A41]">
                          最も低い
                        </span>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card className="border-[#BDBFC3] bg-white p-5 text-center">
        <p className="text-lg font-bold text-[#2F5E9E]">
          関係を見るもので、効果の断定ではありません
        </p>
      </Card>
    </div>
  );
}
