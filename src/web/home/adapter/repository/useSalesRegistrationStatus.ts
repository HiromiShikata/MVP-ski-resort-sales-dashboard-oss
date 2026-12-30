import { useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type { WebFacility } from "../../../domain/facility";
import { salesRegistrationStatus, type SalesRegistrationStatus } from "../../domain/landing-screen";

export function useSalesRegistrationStatus(
  facilities: readonly WebFacility[],
  enabled: boolean,
  loaded: boolean,
): SalesRegistrationStatus {
  const [status, setStatus] = useState<SalesRegistrationStatus>("loading");

  useEffect(() => {
    if (!enabled || !loaded) {
      setStatus("loading");
      return;
    }
    let active = true;
    void Promise.all(
      facilities.map(async (facility) => {
        try {
          const response = await fetch(`${APP_BASE_PATH}/api/sales-records?facilityId=${encodeURIComponent(facility.id)}`, { credentials: "same-origin" });
          if (!response.ok) return null;
          const body = (await response.json()) as { records?: unknown };
          return Array.isArray(body.records) ? body.records.length : null;
        } catch {
          return null;
        }
      }),
    ).then((counts) => {
      if (active) setStatus(salesRegistrationStatus(counts));
    });
    return () => {
      active = false;
    };
  }, [enabled, facilities, loaded]);

  return status;
}
