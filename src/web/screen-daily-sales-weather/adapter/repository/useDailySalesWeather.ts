import { useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { parseWeatherResponse, type WeatherResponse } from "../../domain/sales-weather-rows";

export type WeatherState =
  | { status: "loaded"; facilityId: string; periodDays: number; response: WeatherResponse }
  | { status: "failed"; facilityId: string; periodDays: number }
  | null;

export function useDailySalesWeather(facilityId: string, periodDays: number): WeatherState {
  const [weatherState, setWeatherState] = useState<WeatherState>(null);

  useEffect(() => {
    if (!facilityId) {
      setWeatherState(null);
      return;
    }
    const controller = new AbortController();
    fetch(`${APP_BASE_PATH}/api/weather?facilityId=${encodeURIComponent(facilityId)}&periodDays=${periodDays}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((body: unknown) => {
        const days = parseWeatherResponse(body);
        if (days) setWeatherState({ facilityId, periodDays, status: "loaded", response: days });
        else setWeatherState({ facilityId, periodDays, status: "failed" });
      })
      .catch(() => {
        if (!controller.signal.aborted) setWeatherState({ facilityId, periodDays, status: "failed" });
      });
    return () => controller.abort();
  }, [facilityId, periodDays]);

  return weatherState;
}
