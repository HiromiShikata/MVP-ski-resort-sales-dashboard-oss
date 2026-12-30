import { useMemo, useState } from "react";
import {
  aggregateWeeklyRows,
  buildDailyRows,
  summarizeSales,
  weatherSourceLabel,
} from "./domain/sales-weather-rows";
import { DailySalesWeatherView } from "./adapter/presentation/DailySalesWeatherView";
import { useDailySalesWeather } from "./adapter/repository/useDailySalesWeather";
import { japaneseBusinessDate } from "../../shared/business-date";
import { useSalesRecordList } from "../screen-sales-registration/adapter/repository/useSalesRecordList";
import type { WebFacility } from "../domain/facility";

type Granularity = "daily" | "weekly";

export default function DailySalesWeatherScreen({
  facilityId,
  periodDays,
  facilities,
  registrationAction = null,
}: {
  facilityId: string;
  periodDays: number;
  facilities?: readonly WebFacility[];
  registrationAction?: { label: string; onClick: () => void } | null;
}) {
  const [granularity, setGranularity] = useState<Granularity>("daily");
  const weatherState = useDailySalesWeather(facilityId, periodDays);
  const { records, isLoading: salesLoading, loadError: salesLoadError } = useSalesRecordList(facilityId);
  const currentWeather =
    weatherState?.facilityId === facilityId &&
    weatherState.periodDays === periodDays
      ? weatherState
      : null;
  const weatherDays =
    currentWeather?.status === "loaded" ? currentWeather.response.days : null;
  const endDate =
    currentWeather?.status === "loaded"
      ? currentWeather.response.today
      : japaneseBusinessDate(new Date());
  const dailyRows = useMemo(
    () =>
      buildDailyRows({
        facilityId,
        periodDays,
        endDate,
        weatherDays,
        registeredSales: records,
      }),
    [facilityId, periodDays, endDate, weatherDays, records],
  );
  const chartRows = useMemo(
    () =>
      granularity === "daily" ? dailyRows : aggregateWeeklyRows(dailyRows),
    [granularity, dailyRows],
  );
  const summary = useMemo(() => summarizeSales(dailyRows), [dailyRows]);
  const facilityName = facilities?.find((facility) => facility.id === facilityId)?.name ?? "";

  return (
    <DailySalesWeatherView
      facilityName={facilityName}
      periodDays={periodDays}
      granularity={granularity}
      onGranularityChange={setGranularity}
      weatherSourceLabel={weatherSourceLabel(
        dailyRows,
        facilityId ? (currentWeather?.status ?? "loading") : "unselected",
        currentWeather?.status === "loaded"
          ? (typeof currentWeather.response.observationStationName === "string"
              ? currentWeather.response.observationStationName
              : null)
          : null,
        currentWeather?.status === "loaded"
          ? currentWeather.response.observationStationPublishesWeather !== false
          : true,
        currentWeather?.status === "loaded" ? (currentWeather.response.forecastAreaName ?? null) : null,
      )}
      dailyRows={dailyRows}
      chartRows={chartRows}
      summary={summary}
      registrationAction={registrationAction}
      isLoading={salesLoading || currentWeather === null}
      hasLoadError={salesLoadError !== null || currentWeather?.status === "failed"}
    />
  );
}
