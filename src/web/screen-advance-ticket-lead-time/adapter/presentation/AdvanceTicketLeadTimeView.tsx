import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { currentCumulativeTickets, formatYearOverYearPercent, type AdvanceTicketLeadTimeData } from "../../domain/advanceTicketLeadTimeData";
import { RegistrationGuidance } from "../../../components/registration-guidance/RegistrationGuidance";

const colors = {
  text: "#1B2A41",
  primary: "#2F5E9E",
  accent: "#F2C46D",
  surface: "#F6F7F9",
  line: "#BDBFC3",
  muted: "#565960",
};

const formatTickets = (value: number | null): string => (value === null ? "—" : `${value.toLocaleString("ja-JP")}枚`);

const formatTicketsOrUnregistered = (value: number | null): string => (value === null ? "未登録" : formatTickets(value));

type AdvanceTicketLeadTimeViewProps = {
  data: AdvanceTicketLeadTimeData;
  guidance?: { message: string; action: { label: string; onClick: () => void } | null } | null;
};

export function AdvanceTicketLeadTimeView({ data, guidance = null }: AdvanceTicketLeadTimeViewProps) {
  const largestShare = Math.max(...data.buckets.map((bucket) => bucket.sharePercent ?? 0));
  const yearOverYearText = data.yearOverYearPercent === null ? "—" : formatYearOverYearPercent(data.yearOverYearPercent);
  const todayTickets = currentCumulativeTickets(data.cumulative);
  const latestCurrentSeasonDay = data.cumulative.reduce((latestDay, point) => (
    point.thisSeasonTickets === null ? latestDay : point.daysFromSeasonStart
  ), -1);

  return (
    <div className="grid gap-4 text-[#1B2A41]">
      {guidance ? (
        <RegistrationGuidance
          message={guidance.message}
          action={guidance.action}
        />
      ) : null}
      {data.isBelowLastSeason ? (
        <Card role="alert" className="border-[#F2C46D] bg-white">
          <CardContent className="flex items-center gap-3 p-4">
            <span className="rounded bg-[#F2C46D] px-2 py-0.5 text-xs font-semibold text-[#1B2A41]">注意</span>
            <p className="text-sm font-semibold">{`前年比 ${yearOverYearText}：販促の検討時期です`}</p>
          </CardContent>
        </Card>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="border-[#BDBFC3] bg-white lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base">購入タイミングの分布</CardTitle>
            <p className="text-xs text-[#565960]">利用日の何日前に購入したか（構成比の合計 100%）</p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4" aria-label="購入タイミングの構成比">
              {data.buckets.map((bucket) => (
                <li key={bucket.key}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      {bucket.label}
                      {bucket.sharePercent === largestShare ? (
                        <span className="rounded bg-[#F2C46D] px-1.5 text-[10px] font-semibold">最多</span>
                      ) : null}
                    </span>
                    <b>{bucket.sharePercent === null ? "—" : `${bucket.sharePercent}%`}</b>
                  </div>
                  <div className="mt-1 h-6 w-full rounded bg-[#F6F7F9]">
                    <div
                      className="h-6 rounded bg-[#2F5E9E]"
                      style={{ width: `${bucket.sharePercent ?? 0}%` }}
                      aria-hidden="true"
                    />
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card className="border-[#BDBFC3] bg-white lg:col-span-3">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base">前売り累計の推移 今シーズン vs 昨年</CardTitle>
            <p className="text-xs text-[#565960]">シーズン開始からの日数ごとの累計枚数</p>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <div className="sr-only">{data.cumulative.map((point) => `${point.thisSeasonTickets === null ? "—" : point.thisSeasonTickets} ${point.lastSeasonTickets === null ? "—" : point.lastSeasonTickets}`).join(" ")}</div>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={[...data.cumulative]} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
                  <CartesianGrid stroke={colors.line} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: colors.muted, fontSize: 12 }} stroke={colors.line} />
                  <YAxis
                    tick={{ fill: colors.muted, fontSize: 12 }}
                    stroke={colors.line}
                    tickFormatter={(value: number) => value.toLocaleString("ja-JP")}
                    width={56}
                  />
                  <Tooltip
                    formatter={(value: number) => formatTickets(value)}
                    contentStyle={{ borderColor: colors.line, color: colors.text }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: colors.text }} />
                  <Line
                    type="monotone"
                    dataKey="thisSeasonTickets"
                    name="今シーズン"
                    stroke={colors.primary}
                    strokeWidth={2.5}
                    dot={(props) => props.payload.daysFromSeasonStart === latestCurrentSeasonDay ? (
                      <circle
                        key={props.payload.daysFromSeasonStart}
                        cx={props.cx}
                        cy={props.cy}
                        r={3}
                        fill={colors.primary}
                      />
                    ) : (
                      <g key={props.payload.daysFromSeasonStart} />
                    )}
                  />
                  <Line
                    type="monotone"
                    dataKey="lastSeasonTickets"
                    name="昨年"
                    stroke={colors.line}
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 text-sm">
              <span className={data.isBelowLastSeason ? "font-semibold text-[#1B2A41]" : "font-semibold text-[#2F5E9E]"}>
                {"今日時点の前売り累計: "}
                <span className="whitespace-nowrap">{`今シーズン ${formatTicketsOrUnregistered(todayTickets.thisSeasonTickets)}`}</span>
                {"、"}
                <span className="whitespace-nowrap">{`昨年 ${formatTicketsOrUnregistered(todayTickets.lastSeasonTickets)}`}</span>
                {"、"}
                <span className="whitespace-nowrap">{`前年比 ${yearOverYearText}`}</span>
                {"（昨年の同じ月日までの累計と比べる）"}
              </span>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
