import { useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
export function useAreaVisitorForecast(facilityId: string, enabled = true) {
  const [data, setData] = useState<AreaVisitorForecast | null>(null);
  useEffect(() => {
    if (!enabled) return;
    void fetch(`${APP_BASE_PATH}/api/area-visitor-forecast`, {
      credentials: "same-origin",
    })
      .then((response) => response.json())
      .then((body: AreaVisitorForecast) => setData(body))
      .catch(() => setData(null));
  }, [enabled, facilityId]);
  return data;
}
