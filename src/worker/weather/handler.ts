import { D1FacilityRepository } from "../../adapter/d1/D1FacilityRepository";
import {
  findJmaForecastArea,
  jmaDailyObservationUrl,
  jmaForecastUrl,
} from "../../domain/weather/facility-weather-area";
import { japaneseBusinessDate } from "../../shared/business-date";
import { parseJmaDailyObservation } from "../../domain/weather/parse-jma-daily-observation";
import { parseJmaForecast } from "../../domain/weather/parse-jma-forecast";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import {
  authorizationErrorResponse,
  authorizeRequest,
} from "../session/authorize";
import { canAccessFacility } from "../session/facility-access";

export async function handleGetWeather(
  request: Request,
  env: Env,
): Promise<Response> {
  const authorization = await authorizeRequest(
    request,
    env.DB,
    Date.now(),
    { area: "daily-sales-weather", operation: "read" },
    env.SUPER_ADMIN_LOGIN_ID ?? "",
  );
  if (authorization.kind !== "permitted")
    return authorizationErrorResponse(authorization);
  const facilityId = new URL(request.url).searchParams.get("facilityId") ?? "";
  if (!(await canAccessFacility(env.DB, authorization.user, facilityId)))
    return authorizationErrorResponse({ kind: "forbidden" });
  const facility = await new D1FacilityRepository(env.DB).findById(facilityId);
  const area =
    facility === null ? null : findJmaForecastArea(facility.jmaAreaCode);
  if (area === null) {
    return jsonResponse(
      {
        error: "invalid_request",
        messages: ["指定された施設の予報地域がありません"],
      },
      400,
    );
  }
  const periodDays = new URL(request.url).searchParams.get("periodDays");
  if (periodDays !== "7" && periodDays !== "30" && periodDays !== "90") {
    return jsonResponse(
      {
        error: "invalid_request",
        messages: ["periodDays は 7、30、90 のいずれかです"],
      },
      400,
    );
  }
  const today = japaneseBusinessDate(new Date());
  const dates = listDatesEndingAt(today, Number(periodDays));
  const upstream = await fetch(jmaForecastUrl(area), {
    cf: { cacheTtl: 1800, cacheEverything: true },
  }).catch(() => null);
  if (upstream === null || !upstream.ok) {
    return jsonResponse(
      {
        error: "upstream_unavailable",
        messages: ["気象庁の予報を取得できませんでした"],
      },
      502,
    );
  }
  try {
    const forecastDays = parseJmaForecast(await upstream.json());
    const observationDates = dates.filter((date) => date < today);
    const monthKeys = [
      ...new Set(observationDates.map((date) => date.slice(0, 7))),
    ];
    const observedByDate = new Map<
      string,
      ReturnType<typeof parseJmaDailyObservation>[number]
    >();
    await Promise.all(
      monthKeys.map(async (monthKey) => {
        const [year, month] = monthKey.split("-").map(Number);
        const response = await fetch(
          jmaDailyObservationUrl(area.observationStation, year!, month!),
          { cf: { cacheTtl: 3600, cacheEverything: true } },
        ).catch(() => null);
        if (!response?.ok) {
          console.error("JMA daily observation request failed", {
            monthKey,
            status: response?.status ?? null,
          });
          return;
        }
        try {
          for (const day of parseJmaDailyObservation(
            await response.text(),
            year!,
            month!,
            area.observationStation.pageKind,
          ))
            observedByDate.set(day.date, day);
        } catch (error) {
          console.error("JMA daily observation parse failed", {
            monthKey,
            message: error instanceof Error ? error.message : String(error),
          });
          return;
        }
      }),
    );
    const forecastByDate = new Map(forecastDays.map((day) => [day.date, day]));
    const days = dates.map((date) => {
      const observed = observedByDate.get(date);
      if (date < today)
        return {
          date,
          kind: "observed" as const,
          weather: observed?.weather ?? null,
          temperatureMaxCelsius: observed?.temperatureMaxCelsius ?? null,
          temperatureMinCelsius: observed?.temperatureMinCelsius ?? null,
          snowDepthCentimeters: observed?.snowDepthCentimeters ?? null,
        };
      const forecast = forecastByDate.get(date);
      return {
        date,
        kind: "forecast" as const,
        weather: forecast?.weather ?? null,
        temperatureMaxCelsius: forecast?.temperatureMaxCelsius ?? null,
        temperatureMinCelsius: forecast?.temperatureMinCelsius ?? null,
        snowDepthCentimeters: null,
      };
    });
    return jsonResponse(
      {
        source: "気象庁",
        areaName: area.name,
        observationStationName: area.observationStation.name,
        observationStationPublishesWeather: area.observationStation.pageKind === "local",
        forecastAreaName: area.forecastName,
        today,
        days,
      },
      200,
    );
  } catch {
    return jsonResponse(
      {
        error: "upstream_invalid",
        messages: ["気象庁の予報データを読み取れませんでした"],
      },
      502,
    );
  }
}

function listDatesEndingAt(endDate: string, periodDays: number): string[] {
  const endTime = Date.UTC(
    Number(endDate.slice(0, 4)),
    Number(endDate.slice(5, 7)) - 1,
    Number(endDate.slice(8, 10)),
  );
  return Array.from({ length: periodDays }, (_, index) =>
    new Date(endTime - (periodDays - index - 1) * 86400000)
      .toISOString()
      .slice(0, 10),
  );
}
