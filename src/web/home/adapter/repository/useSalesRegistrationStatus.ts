import { useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { salesRegistrationStatus, type SalesRegistrationStatus } from "../../domain/landing-screen";

export function useSalesRegistrationStatus(
  enabled: boolean,
): SalesRegistrationStatus {
  const [status, setStatus] = useState<SalesRegistrationStatus>("loading");
  const [trackedEnabled, setTrackedEnabled] = useState(enabled);
  if (trackedEnabled !== enabled) {
    setTrackedEnabled(enabled);
    setStatus("loading");
  }

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void fetch(`${APP_BASE_PATH}/api/sales-registration-status`, { credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as { registered?: unknown };
        if (typeof body.registered !== "boolean") throw new Error("invalid response");
        if (active) setStatus(salesRegistrationStatus(body.registered));
      })
      .catch(() => {
        if (active) setStatus(salesRegistrationStatus(null));
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  return status;
}
