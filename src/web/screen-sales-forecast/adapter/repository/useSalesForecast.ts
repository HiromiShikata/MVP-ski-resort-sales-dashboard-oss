import { useEffect, useMemo, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { forecastSalesByDay } from "../../domain/forecast-sales-by-day";
import type { SalesRecord, SalesHistory } from "../../domain/sales-history";
import { sumSalesByDate } from "../../domain/sales-history";
import type { ChartPoint, ExplanationView, FactorEffect, SalesForecastViewData } from "../../domain/sales-forecast";
import type { ForecastDay } from "../../domain/forecast-sales-by-day";

const HORIZON_DAYS = 7;
const MAX_PAST_DAYS = 28;
const CROWDED_THRESHOLD = 1.2;

type SalesRecordsResponse = { records: SalesRecord[] };
type ForecastResponse = {
  areaName?: string | null;
  days: { date: string; expectedYen: number | null; lowYen: number | null; highYen: number | null }[];
  factors: FactorEffect[];
  explanation?: { modelId: string; body: string | null; unavailableReason?: "insufficient_history" | "ai_unavailable" };
};

export type SalesForecastState = (SalesForecastViewData & { areaName: string | null }) & { status?: "loading" | "empty" | "failed" };
type SalesForecastData = SalesForecastViewData & { areaName: string | null };
type SalesForecastLoadState = { status: "loading" | "empty" | "failed" } | { history: SalesHistory; serverForecast: ForecastResponse };

function toManYen(yen: number): number {
  return Math.round(yen / 10_000);
}

function shortDate(date: string): string {
  const [, month, day] = date.split("-");
  return `${Number(month)}/${Number(day)}`;
}

function loadSalesHistory(facilityId: string): Promise<SalesHistory> {
  return fetch(`${APP_BASE_PATH}/api/sales-records?facilityId=${encodeURIComponent(facilityId)}`, { credentials: "same-origin" })
    .then(async (response) => {
      if (!response.ok) throw new Error(String(response.status));
      const body = (await response.json()) as Partial<SalesRecordsResponse>;
      return { days: sumSalesByDate(Array.isArray(body.records) ? body.records : []), source: "api" as const };
    });
}

function loadServerForecast(facilityId: string): Promise<ForecastResponse> {
  return fetch(`${APP_BASE_PATH}/api/forecast?facilityId=${encodeURIComponent(facilityId)}`, { credentials: "same-origin" })
    .then(async (response) => {
      if (!response.ok) throw new Error(String(response.status));
      const body = (await response.json()) as Partial<ForecastResponse>;
      if (!Array.isArray(body.days) || !Array.isArray(body.factors)) throw new Error("invalid forecast response");
      return body as ForecastResponse;
    });
}

function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

function buildSalesForecastView(history: SalesHistory, periodDays: number, serverForecast: ForecastResponse): SalesForecastData {
  const localForecast = forecastSalesByDay(history.days, HORIZON_DAYS);
  const serverDays: ForecastDay[] = serverForecast.days.flatMap((day) => {
    if (day.expectedYen === null || day.lowYen === null || day.highYen === null) return [];
    return [{
      date: day.date,
      expectedYen: day.expectedYen,
      salesYen: day.expectedYen,
      lowerYen: day.lowYen,
      upperYen: day.highYen,
      weekdayFactor: localForecast.weekdayFactors[weekdayOf(day.date)] ?? 1,
    }];
  });
  const forecast = { ...localForecast, days: serverDays };
  const past = history.days.slice(-Math.min(Math.max(periodDays, 1), MAX_PAST_DAYS));
  const lastActual = past[past.length - 1];
  const serverChartDays = serverForecast.days.map((day) => ({
    label: shortDate(day.date),
    actual: null,
    forecast: day.expectedYen === null ? null : toManYen(day.expectedYen),
    range: day.lowYen === null || day.highYen === null ? null : [toManYen(day.lowYen), toManYen(day.highYen)] as [number, number],
  }));
  const chartData: ChartPoint[] = [
    ...past.map((day) => ({
      label: shortDate(day.date),
      actual: toManYen(day.salesYen),
      forecast: day === lastActual && serverDays.length > 0 ? toManYen(day.salesYen) : null,
      range: day === lastActual && serverDays.length > 0 ? ([toManYen(day.salesYen), toManYen(day.salesYen)] as [number, number]) : null,
    })),
    ...serverChartDays,
  ];
  const crowdedDays = serverDays.filter((day) => day.weekdayFactor >= CROWDED_THRESHOLD);
  const weekendFactor = (localForecast.weekdayFactors[0] + localForecast.weekdayFactors[6]) / 2;
  const serverFactors = serverForecast.factors.filter((factor) => ["前売り券販売", "天気予報", "積雪"].includes(factor.name));
  const areaName = typeof serverForecast.areaName === "string" ? serverForecast.areaName : null;
  const factors: FactorEffect[] = [
    { name: "曜日", detail: "土日の売上（直近4週の実績から算出）", effectPercent: serverDays.length === 0 ? null : Math.round((weekendFactor - 1) * 100) },
    { name: "祝日・連休", detail: "期間内の祝日と連休", effectPercent: null },
    ...(serverFactors.length === 3 ? serverFactors : [
      { name: "天気予報", detail: areaName === null ? "気象庁の予報（効果は未算出）" : `気象庁 ${areaName}の予報（効果は未算出）`, effectPercent: null },
      { name: "積雪", detail: "ゲレンデの積雪量（効果は未算出）", effectPercent: null },
      { name: "前売り券販売", detail: "登録済み前売り券の利用日別売上（効果は未算出）", effectPercent: null },
    ]),
  ];
  const summary = serverDays.length === 0 ? null : {
    totalYen: serverDays.reduce((sum, day) => sum + day.salesYen, 0),
    lowerYen: serverDays.reduce((sum, day) => sum + day.lowerYen, 0),
    upperYen: serverDays.reduce((sum, day) => sum + day.upperYen, 0),
  };
  const firstDate = serverForecast.days[0]?.date ?? "";
  const lastDate = serverForecast.days[serverForecast.days.length - 1]?.date ?? firstDate;
  const explanation: ExplanationView | null = serverForecast.explanation?.body !== null && serverForecast.explanation?.body !== undefined
    ? serverForecast.explanation.body
    : serverForecast.explanation?.unavailableReason === "insufficient_history"
      ? { kind: "insufficient_history", message: "登録が足りないため、説明はありません" }
      : serverForecast.explanation?.unavailableReason === "ai_unavailable"
        ? { kind: "error", message: "AIから説明を取得できませんでした" }
        : null;
  return { history, forecast, summary, chartData, crowdedDays, factors, rangeLabel: `${shortDate(firstDate)}〜${shortDate(lastDate)}`, boundaryLabel: shortDate(lastActual.date), explanation, areaName };
}

export function useSalesForecast(facilityId: string, periodDays: number): SalesForecastState {
  const [state, setState] = useState<SalesForecastLoadState>({ status: facilityId === "" ? "empty" : "loading" });
  const [trackedFacilityId, setTrackedFacilityId] = useState(facilityId);
  if (trackedFacilityId !== facilityId) {
    setTrackedFacilityId(facilityId);
    setState({ status: facilityId === "" ? "empty" : "loading" });
  }

  useEffect(() => {
    let active = true;
    if (!facilityId) return () => { active = false; };
    Promise.all([loadSalesHistory(facilityId), loadServerForecast(facilityId)]).then(([history, serverForecast]) => {
      if (!active) return;
      setState(history.days.length === 0 ? { status: "empty" } : { history, serverForecast });
    }).catch(() => {
      if (active) setState({ status: "failed" });
    });
    return () => { active = false; };
  }, [facilityId]);

  return useMemo<SalesForecastState>(() => ("history" in state ? buildSalesForecastView(state.history, periodDays, state.serverForecast) : state as SalesForecastState), [state, periodDays]);
}
