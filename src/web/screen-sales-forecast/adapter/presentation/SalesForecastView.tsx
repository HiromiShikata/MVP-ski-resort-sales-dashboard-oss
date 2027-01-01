import {
  Area,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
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
import type { SalesForecastViewData } from "../../domain/sales-forecast";
import { formatSalesForecastManYen } from "../../domain/sales-forecast-examples";
import { isolatedPointDot } from "../../../lib/chart-isolated-point";

const weekdayLabels = ["日", "月", "火", "水", "木", "金", "土"];

function shortDate(date: string): string {
  const [, month, day] = date.split("-");
  return `${Number(month)}/${Number(day)}`;
}

function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

function formatPercent(value: number | null): string {
  if (value === null) return "—";
  if (value === 0) return "±0%";
  return `${value > 0 ? "＋" : "−"}${Math.abs(value)}%`;
}

type SalesForecastStatusView = { status: "loading" | "empty" | "failed" };
type SalesForecastView = (SalesForecastViewData & { areaName: string | null }) | SalesForecastStatusView;

const emptyForecastFactors = [
  "曜日",
  "祝日・連休",
  "天気予報",
  "積雪",
  "前売り券販売",
];

function isStatusView(
  view: SalesForecastView,
): view is SalesForecastStatusView {
  return "status" in view;
}

export function SalesForecastView({ view }: { view: SalesForecastView }) {
  if (isStatusView(view)) {
    if (view.status === "empty") {
      return (
        <div className="forecast-empty">
          <div className="forecast-empty-header">
            <div className="forecast-empty-title">AI売上予測</div>
            <span className="forecast-empty-badge">
              売上の登録がありません
            </span>
          </div>
          <div className="forecast-empty-layout">
            <div className="forecast-empty-main">
              <div className="forecast-empty-summary">
                {[
                  ["来週の予測売上", "— 万円", "予測範囲 —"],
                  ["前年同週", "—", "実績 —"],
                  ["予測の対象期間", "—", "施設 —"],
                ].map(([label, value, detail]) => (
                  <div key={label} className="forecast-empty-card">
                    <div className="forecast-empty-card-header">
                      <p className="forecast-empty-label">{label}</p>
                    </div>
                    <div className="forecast-empty-card-content">
                      <p className="forecast-empty-value">{value}</p>
                      <p className="forecast-empty-detail">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="forecast-empty-card">
                <div className="forecast-empty-card-header">
                  <div className="forecast-empty-chart-title">
                    日別の実績と予測
                  </div>
                </div>
                <div className="forecast-empty-chart-content">
                  <div className="forecast-empty-chart">
                    <p className="forecast-empty-chart-message">
                      売上を登録すると予測が表示されます
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <aside className="forecast-empty-explanation">
              <div className="forecast-empty-explanation-header">
                <div className="forecast-empty-explanation-title">AI の説明</div>
                <button type="button" className="forecast-empty-close">
                  閉じる
                </button>
              </div>
              <p className="forecast-empty-explanation-intro">
                効いた要因（登録実績と気象庁の予報から）
              </p>
              <div className="forecast-empty-factors">
                {emptyForecastFactors.map((factor) => (
                  <div key={factor} className="forecast-empty-factor">
                    <div className="forecast-empty-factor-label">
                      <span>{factor}</span>
                      <span>—</span>
                    </div>
                    <div className="forecast-empty-factor-bar" />
                  </div>
                ))}
              </div>
              <p className="forecast-empty-explanation-date">
                説明の作成日時 —
              </p>
            </aside>
          </div>
        </div>
      );
    }
    const messages = {
      loading: { badge: "売上予測", body: "売上の実績を読み込んでいます…" },
      empty: {
        badge: "売上の登録がありません",
        body: "売上を登録すると予測が表示されます",
      },
      failed: { badge: "売上予測", body: "売上の取得に失敗しました" },
    } as const;
    const message = messages[view.status];
    return (
      <div>
        <div>
          <div>AI売上予測</div>
          <span>{message.badge}</span>
        </div>
        <p>{message.body}</p>
      </div>
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-5 text-[#1B2A41]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif text-xl font-bold">AI売上予測</h2>
        <span className="rounded bg-[#E9EFF8] px-2 py-0.5 text-xs text-[#2F5E9E]">
          {view.history.source === "api"
            ? "売上実績から予測"
            : "売上の登録がありません"}
        </span>
      </div>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid gap-5">
          <Card className="border-[#BDBFC3] bg-white">
            <CardHeader className="pb-2">
              <p className="text-xs text-[#565960]">
                来週の予測売上（{view.rangeLabel}）
              </p>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                {view.summary === null ? "—" : formatSalesForecastManYen(view.summary.totalYen)}{" "}
                {view.summary !== null && <span className="text-base">万円</span>}
              </p>
              <p className="mt-2 text-sm">
                {view.summary === null
                  ? "予測範囲 —"
                  : `予測範囲 ${formatSalesForecastManYen(view.summary.lowerYen)}〜${formatSalesForecastManYen(view.summary.upperYen)} 万円（80%）`}
              </p>
              {view.summary === null ? (
                <p className="mt-2 text-sm">同じ曜日の売上が3回分以上で予測を表示します</p>
              ) : view.forecast.days.length < 7 ? (
                <p className="mt-2 text-sm">予測できた{view.forecast.days.length}日分の合計</p>
              ) : null}
            </CardContent>
          </Card>
          <Card className="border-[#BDBFC3] bg-white">
            <CardHeader className="pb-2">
              <p className="text-xs text-[#565960]">
                予測来場者数（{view.rangeLabel}）
              </p>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                <span aria-label="未算出" className="before:content-['—']" />
              </p>
              <p className="mt-2 text-sm">予測範囲 —</p>
            </CardContent>
          </Card>
          <Card className="border-[#BDBFC3] bg-white">
            <CardHeader className="pb-2">
              <p className="text-xs text-[#565960]">混雑が見込まれる日</p>
            </CardHeader>
            <CardContent>
              {view.crowdedDays.length === 0 ? (
                <p className="text-sm">{view.forecast.days.length === 0 ? "—" : "平均の1.2倍を超える日はありません"}</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {view.crowdedDays.map((day) => (
                    <li
                      key={day.date}
                      className="rounded-md border border-[#F2C46D] bg-[#FDF5E4] px-3 py-1.5"
                    >
                      <span className="text-lg font-bold">
                        {shortDate(day.date)}（
                        {weekdayLabels[weekdayOf(day.date)]}）
                      </span>
                      <span className="ml-2 text-sm">
                        {formatSalesForecastManYen(day.salesYen)} 万円
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-[#565960]">
                直近4週の平均の1.2倍以上を予測した日
              </p>
            </CardContent>
          </Card>
        </div>
        <aside className="rounded-lg border border-[#BDBFC3] bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">AI の説明</h3>
            <button
              type="button"
              className="text-sm text-[#2F5E9E]"
            >
              閉じる
            </button>
          </div>
          <div className="mt-4 grid gap-3">
            <p className="text-sm">効いた要因（登録実績と気象庁{view.areaName === null ? "" : ` ${view.areaName}`}の予報から）</p>
            {view.factors.map((factor) => (
              <div key={factor.name}>
                <div className="flex justify-between text-xs">
                  <span>{factor.name}</span>
                  <span>{formatPercent(factor.effectPercent)}</span>
                </div>
                <p className="mt-1 text-xs text-[#565960]">{factor.detail}</p>
                <div className="mt-1 h-2 rounded bg-[#E9EFF8]">
                  <div
                    className="h-2 rounded bg-[#2F5E9E]"
                    style={{
                      width: `${Math.min(Math.abs(factor.effectPercent ?? 0), 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
            {view.explanation && (
              <p className="border-t pt-3 text-sm leading-6">
                {typeof view.explanation === "string" ? view.explanation : view.explanation.message}
              </p>
            )}
          </div>
        </aside>
      </div>
      <Card className="border-[#BDBFC3] bg-white">
        <CardHeader>
          <CardTitle className="font-serif text-base font-bold">
            日別の実績と予測（予測範囲 80%）
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="h-72 w-full"
            role="img"
            aria-label="日別の売上実績と7日間の予測"
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={view.chartData}
                margin={{ top: 24, right: 24, bottom: 0, left: 0 }}
              >
                <CartesianGrid
                  stroke="#BDBFC3"
                  strokeDasharray="3 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#565960", fontSize: 12 }}
                  stroke="#BDBFC3"
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: "#565960", fontSize: 12 }}
                  stroke="#BDBFC3"
                  unit="万"
                  width={56}
                />
                <Tooltip
                  formatter={(value, name) => {
                    const text = Array.isArray(value)
                      ? `${value[0]}〜${value[1]} 万円`
                      : `${value} 万円`;
                    const labels: Record<string, string> = {
                      actual: "実績",
                      forecast: "予測",
                      range: "予測範囲",
                    };
                    return [text, labels[String(name)] ?? String(name)];
                  }}
                />
                <Area
                  dataKey="range"
                  stroke="none"
                  fill="#2F5E9E"
                  fillOpacity={0.15}
                  isAnimationActive={false}
                  connectNulls={false}
                />
                <Line
                  dataKey="actual"
                  stroke="#565960"
                  strokeWidth={2}
                  dot={isolatedPointDot(view.chartData, "actual", "#565960") as NonNullable<ComponentProps<typeof Line>["dot"]>}
                  isAnimationActive={false}
                  connectNulls={false}
                />
                <Line
                  dataKey="forecast"
                  stroke="#2F5E9E"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#2F5E9E" }}
                  isAnimationActive={false}
                  connectNulls={false}
                >
                  <LabelList
                    dataKey="forecast"
                    position="top"
                    fill="#1B2A41"
                    fontSize={12}
                  />
                </Line>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#565960]">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-5 bg-[#565960]" />
              実績（{view.boundaryLabel}まで）
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-1 w-5 bg-[#2F5E9E]" />
              予測
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-5 bg-[#2F5E9E]/15" />
              予測範囲（80%）
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
