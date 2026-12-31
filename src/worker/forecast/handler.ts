import { D1AiExplanationCacheRepository } from "../../adapter/d1/D1AiExplanationCacheRepository";
import { D1FacilityRepository } from "../../adapter/d1/D1FacilityRepository";
import { D1SalesRecordRepository } from "../../adapter/d1/D1SalesRecordRepository";
import { D1AdvanceTicketRecordRepository } from "../../adapter/d1/D1AdvanceTicketRecordRepository";
import { D1AiQuestionUsageStore } from "../../adapter/d1/D1AiQuestionUsageStore";
import { AI_DAILY_LIMIT_MESSAGE } from "../ai-question/daily-limit-message";
import { buildExplanationMessages, explanationModelId, type JmaForecastSummary } from "../../domain/ai-forecast/explanation";
import { utcDay } from "../../domain/ai-question/ai-question";
import { forecastDays, nextDates, type DailySalesTotal, type ForecastDay } from "../../domain/ai-forecast/sales-forecast";
import {
  applyTemperatureAdjustment,
  fitTemperatureAdjustment,
  type AdjustedForecastDay,
  type ObservedTemperature,
  type WeatherAdjustment,
} from "../../domain/ai-forecast/weather-adjustment";
import { calculateSnowEffectPercent, type ObservedSnowDepth } from "../../domain/ai-forecast/snow-adjustment";
import { findJmaForecastArea, jmaDailyObservationUrl, jmaForecastUrl, type JmaForecastArea } from "../../domain/weather/facility-weather-area";
import { parseJmaDailyObservation, type ObservedWeatherDay } from "../../domain/weather/parse-jma-daily-observation";
import { parseJmaForecast } from "../../domain/weather/parse-jma-forecast";
import { isWithinWorkersAiInputBudget, WORKERS_AI_DAILY_CALL_LIMIT, WORKERS_AI_MAX_OUTPUT_TOKENS } from "../../domain/workers-ai/input-budget";
import { japaneseBusinessDate } from "../../shared/business-date";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import { authorizationErrorResponse, authorizeRequest } from "../session/authorize";
import { canAccessFacility } from "../session/facility-access";

const forecastHorizonDays = 7;

export async function handleGetForecast(request: Request, env: Env): Promise<Response> {
  const nowMs = Date.now();
  const authorization = await authorizeRequest(request, env.DB, nowMs, { area: "ai-sales-forecast", operation: "read" }, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (authorization.kind !== "permitted") return authorizationErrorResponse(authorization);
  const facilityId = new URL(request.url).searchParams.get("facilityId");
  if (facilityId === null || facilityId === "") return jsonResponse({ error: "invalid_request", messages: ["施設を指定してください"] }, 400);
  if (!(await canAccessFacility(env.DB, authorization.user, facilityId))) return authorizationErrorResponse({ kind: "forbidden" });
  const facility = await new D1FacilityRepository(env.DB).findById(facilityId);
  if (facility === null) return jsonResponse({ error: "unregistered_facility", messages: ["登録されていない施設です"] }, 400);

  const today = japaneseBusinessDate(new Date(nowMs));
  const history = dailyTotals(await new D1SalesRecordRepository(env.DB).findByFacilityId(facilityId));
  const advanceTickets = await new D1AdvanceTicketRecordRepository(env.DB).findByFacilityId(facilityId);
  const baseDays = forecastDays(history, nextDates(today, forecastHorizonDays), advanceTickets.map((ticket) => ({ usageDate: ticket.usageDate, ticketCount: ticket.ticketCount, amountYen: ticket.amountYen })));
  const area = findJmaForecastArea(facility.jmaAreaCode);
  const jma = area === null ? null : await fetchJmaSummary(area);
  const observedWeather = area === null ? [] : await fetchObservedWeather(area, history.map((entry) => entry.date));
  const observed = observedWeather.flatMap((day) => day.temperatureMaxCelsius === null ? [] : [{ date: day.date, temperatureMaxCelsius: day.temperatureMaxCelsius }]);
  const adjustment = weatherAdjustmentFor(area, jma, observed, history);
  const days = applyTemperatureAdjustment(baseDays, new Map((jma ?? []).map((day) => [day.date, day.temperatureMaxCelsius])), adjustment);
  const targetDates = baseDays.map((day) => day.date);
  const ticketEffectPercent = advanceTicketEffectPercent(history, targetDates, advanceTickets.map((ticket) => ({ usageDate: ticket.usageDate, ticketCount: ticket.ticketCount, amountYen: ticket.amountYen })));
  const weatherEffectPercent = temperatureEffectPercent(baseDays, days, adjustment);
  const snowEffectPercent = calculateSnowEffectPercent(history, observedWeather.map((day): ObservedSnowDepth => ({ date: day.date, snowDepthCentimeters: day.snowDepthCentimeters })));
  const explanation = await explanationFor(env, { facilityId, facilityName: facility.name, today, nowMs, days, sampleDays: history.length, jma, adjustment });
  return jsonResponse(
    {
      facility: { id: facility.id, name: facility.name },
      areaName: area?.name ?? null,
      forecastDate: today,
      days,
      factors: [
        { name: "前売り券販売", detail: ticketEffectPercent === null ? "予測期間内に登録済み前売り券がないため算出していません" : "予測期間内の登録済み前売り券売上を予測なしと比較して算出しています", effectPercent: ticketEffectPercent },
        { name: "天気予報", detail: adjustment.applied ? (weatherEffectPercent === null ? "予測期間内に気温補正が適用された日がないため算出していません" : "気象庁の予報による気温補正の平均変化率です") : adjustment.reason, effectPercent: weatherEffectPercent },
        { name: "積雪", detail: snowEffectPercent === null ? "過去の積雪日と無積雪日の比較に必要な観測がありません（予測日には適用していません）" : "過去の積雪日と無積雪日の売上差です（予測日には適用していません）", effectPercent: snowEffectPercent },
      ],
      weatherAdjustment: adjustment,
      explanation: { modelId: explanation.modelId, body: explanation.body, ...(explanation.unavailableReason === undefined ? {} : { unavailableReason: explanation.unavailableReason }) },
    },
    200,
  );
}

function weatherAdjustmentFor(
  area: JmaForecastArea | null,
  jma: JmaForecastSummary[] | null,
  observed: ObservedTemperature[],
  history: DailySalesTotal[],
): WeatherAdjustment {
  if (area === null) return { applied: false, reason: "指定された施設の予報地域がないため補正していません", sampleDays: 0 };
  if (jma === null) return { applied: false, reason: "気象庁の予報を取得できなかったため補正していません", sampleDays: 0 };
  if (observed.length === 0) return { applied: false, reason: "気象庁の観測データを取得できなかったため補正していません", sampleDays: 0 };
  return fitTemperatureAdjustment(history, observed);
}

async function fetchObservedWeather(area: JmaForecastArea, dates: string[]): Promise<ObservedWeatherDay[]> {
  const monthKeys = [...new Set(dates.map((date) => date.slice(0, 7)))];
  const perMonth = await Promise.all(
    monthKeys.map(async (monthKey) => {
      const [year, month] = monthKey.split("-").map(Number);
      const response = await fetch(jmaDailyObservationUrl(area.observationStation, year!, month!), { cf: { cacheTtl: 3600, cacheEverything: true } }).catch(() => null);
      if (!response?.ok) {
        console.error("JMA daily observation request failed", { monthKey, status: response?.status ?? null });
        return [];
      }
      try {
        return parseJmaDailyObservation(await response.text(), year!, month!, area.observationStation.pageKind);
      } catch (error) {
        console.error("JMA daily observation parse failed", { monthKey, message: error instanceof Error ? error.message : String(error) });
        return [];
      }
    }),
  );
  const dateSet = new Set(dates);
  return perMonth.flat().filter((day) => dateSet.has(day.date));
}

function advanceTicketEffectPercent(
  history: readonly DailySalesTotal[],
  targetDates: readonly string[],
  advanceTickets: readonly { usageDate: string; ticketCount: number; amountYen: number }[],
): number | null {
  const targetDateSet = new Set(targetDates);
  if (!advanceTickets.some((ticket) => targetDateSet.has(ticket.usageDate))) return null;
  const withoutTickets = forecastDays(history, targetDates);
  const withTickets = forecastDays(history, targetDates, advanceTickets);
  const withoutTotal = withoutTickets.reduce((sum, day) => sum + (day.expectedYen ?? 0), 0);
  const withTotal = withTickets.reduce((sum, day) => sum + (day.expectedYen ?? 0), 0);
  if (withoutTotal === 0) return null;
  return Math.round(((withTotal - withoutTotal) / withoutTotal) * 100);
}

function temperatureEffectPercent(baseDays: readonly ForecastDay[], adjustedDays: readonly AdjustedForecastDay[], adjustment: WeatherAdjustment): number | null {
  if (!adjustment.applied) return null;
  const percentages = adjustedDays.flatMap((day, index) => {
    const base = baseDays[index]?.expectedYen ?? null;
    return day.weatherShiftYen === null || base === null || base === 0 ? [] : [(day.weatherShiftYen / base) * 100];
  });
  if (percentages.length === 0) return null;
  return Math.round(percentages.reduce((sum, percentage) => sum + percentage, 0) / percentages.length);
}

function dailyTotals(records: { date: string; salesYen: number }[]): DailySalesTotal[] {
  const totals = new Map<string, number>();
  for (const record of records) totals.set(record.date, (totals.get(record.date) ?? 0) + record.salesYen);
  return [...totals.entries()].map(([date, salesYen]) => ({ date, salesYen }));
}

async function fetchJmaSummary(area: JmaForecastArea): Promise<JmaForecastSummary[] | null> {
  const upstream = await fetch(jmaForecastUrl(area), { cf: { cacheTtl: 1800, cacheEverything: true } }).catch(() => null);
  if (upstream === null || !upstream.ok) return null;
  return parseJmaForecast(await upstream.json().catch(() => null)).map((day) => ({
    date: day.date,
    weather: day.weather,
    temperatureMaxCelsius: day.temperatureMaxCelsius,
    temperatureMinCelsius: day.temperatureMinCelsius,
  }));
}

type ExplanationInput = {
  facilityId: string;
  facilityName: string;
  today: string;
  nowMs: number;
  days: AdjustedForecastDay[];
  sampleDays: number;
  jma: JmaForecastSummary[] | null;
  adjustment: WeatherAdjustment;
};

type ExplanationResult = { modelId: string; body: string | null; unavailableReason?: "insufficient_history" | "ai_unavailable"; dailyLimitReached?: boolean };

async function explanationFor(env: Env, input: ExplanationInput): Promise<ExplanationResult> {
  const cache = new D1AiExplanationCacheRepository(env.DB);
  const cached = await cache.find(input.facilityId, input.today);
  if (cached !== null) return cached;
  const explanation = await generateExplanation(env, input);
  if (explanation.dailyLimitReached === true || explanation.body === null) return explanation;
  await cache.insert(input.facilityId, input.today, { modelId: explanation.modelId, body: explanation.body }, new Date(input.nowMs).toISOString());
  return explanation;
}

async function generateExplanation(env: Env, input: ExplanationInput): Promise<ExplanationResult> {
  const hasStatisticalForecast = input.days.some((day) => day.expectedYen !== null);
  if (!hasStatisticalForecast) return { modelId: explanationModelId, body: null, unavailableReason: "insufficient_history" };
  if (env.AI === undefined) return { modelId: explanationModelId, body: null, unavailableReason: "ai_unavailable" };
  try {
    const messages = buildExplanationMessages({ facilityName: input.facilityName, sampleDays: input.sampleDays, days: input.days, jma: input.jma, adjustment: input.adjustment });
    if (!isWithinWorkersAiInputBudget(messages)) {
      console.error("AI explanation skipped because its input is over the Workers AI budget", { facilityId: input.facilityId });
      return { modelId: explanationModelId, body: null, unavailableReason: "ai_unavailable" };
    }
    if (!(await new D1AiQuestionUsageStore(env.DB).tryConsumeDailyCall(utcDay(input.nowMs), WORKERS_AI_DAILY_CALL_LIMIT))) {
      return { modelId: explanationModelId, body: AI_DAILY_LIMIT_MESSAGE, dailyLimitReached: true };
    }
    const result = await env.AI.run(explanationModelId, { messages, max_tokens: WORKERS_AI_MAX_OUTPUT_TOKENS });
    const text = typeof result === "object" && result !== null && "response" in result ? (result as { response: unknown }).response : null;
    const body = typeof text === "string" ? text.trim() : "";
    return body === ""
      ? { modelId: explanationModelId, body: null, unavailableReason: "ai_unavailable" }
      : { modelId: explanationModelId, body };
  } catch (error) {
    console.error("AI explanation request failed", { facilityId: input.facilityId, error: error instanceof Error ? error.message : String(error) });
    return { modelId: explanationModelId, body: null, unavailableReason: "ai_unavailable" };
  }
}
