import { useEffect, useMemo, useState } from "react";
import {
  aggregateWeeklyRows,
  buildDailyRows,
  summarizeSales,
  weatherSourceLabel,
} from "./domain/sales-weather-rows";
import { DailySalesWeatherView } from "./adapter/presentation/DailySalesWeatherView";
import { weatherLabel } from "./adapter/presentation/weather-presentation";
import { useDailySalesWeather } from "./adapter/repository/useDailySalesWeather";
import { japaneseBusinessDate } from "../../shared/business-date";
import { useSalesRecordList } from "../screen-sales-registration/adapter/repository/useSalesRecordList";
import type { WebFacility } from "../domain/facility";
import { canReadScreen } from "../home/domain/screen-access";
import type { Role } from "../../domain/auth/permission";

type Granularity = "daily" | "weekly";

export default function DailySalesWeatherScreen({
  facilityId,
  periodDays,
  facilities,
  facilitiesLoaded = false, onOpen, onExampleQuestionsChange, role,
}: {
  facilityId: string;
  periodDays: number;
  facilities?: readonly WebFacility[];
  facilitiesLoaded?: boolean; onOpen?: (screen: import("../home/domain/screens").ScreenKey) => void; onExampleQuestionsChange?: (questions: readonly string[]) => void; role?: Role;
}) {
  const [granularity, setGranularity] = useState<Granularity>("daily");
  const { records, isLoading: salesLoading, loadError: salesLoadError, loadedFacilityId: salesLoadedFacilityId } = useSalesRecordList(facilityId);
  const weatherState = useDailySalesWeather(facilityId, periodDays);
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
  const examples = useMemo(() => {
    if (summary.totalTenThousandYen === null || salesLoadedFacilityId !== facilityId || salesLoading || salesLoadError !== null) return [];
    const numberFormat = new Intl.NumberFormat("ja-JP");
    const salesRow = summary.bestRow;
    const weatherRow = dailyRows.at(-1);
    if (!salesRow || salesRow.salesTenThousandYen === null || !weatherRow || weatherRow.weather === null) return [];
    return [
      `「期間の売上合計」の「${numberFormat.format(summary.totalTenThousandYen)} 万円」について教えて`,
      `「${salesRow.label}」の「${numberFormat.format(salesRow.salesTenThousandYen)} 万円」について教えて`,
      `「${weatherRow.label}」の「${weatherLabel(weatherRow.weather)}」について教えて`,
    ];
  }, [dailyRows, facilityId, salesLoadError, salesLoadedFacilityId, salesLoading, summary]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  const emptyFacilities = facilitiesLoaded && (facilities?.length ?? 0) === 0;
  const actionTarget = emptyFacilities ? "facility-registration" : "sales-registration";
  const action = canReadScreen({ role, releasedScreens: undefined, key: actionTarget }) ? { label: emptyFacilities ? "施設の登録" : "売上の登録", onClick: () => onOpen?.(actionTarget) } : null;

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
      guidance={facilitiesLoaded && !salesLoading && salesLoadError === null && (emptyFacilities || (salesLoadedFacilityId === facilityId && records.length === 0)) ? { message: emptyFacilities ? "施設と売上を登録すると、日別・週別の売上と天気の関係を表示できます。" : "売上を登録すると、日別・週別の売上と天気の関係を表示できます。", action } : null}
    />
  );
}
