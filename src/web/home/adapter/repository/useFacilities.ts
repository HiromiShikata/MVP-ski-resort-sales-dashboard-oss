import { useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type { WebFacility } from "../../../domain/facility";

export function useFacilities(): {
  facilities: WebFacility[];
  loaded: boolean;
  error: string | null;
  addFacility: (facility: WebFacility) => void;
} {
  const [facilities, setFacilities] = useState<WebFacility[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${APP_BASE_PATH}/api/facilities`, { credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as { facilities?: unknown };
        if (!Array.isArray(body.facilities))
          throw new Error("invalid response");
        if (active) {
          setFacilities(body.facilities as WebFacility[]);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("登録済みの施設を読み込めませんでした");
      });
    return () => {
      active = false;
    };
  }, []);

  const addFacility = (facility: WebFacility) => {
    setFacilities((current) =>
      current.some((item) => item.id === facility.id)
        ? current
        : [...current, facility],
    );
    setError(null);
  };

  return { facilities, loaded, error, addFacility };
}
