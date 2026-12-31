import { useCallback, useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
type Tenant = { id: string; name: string };
async function requestTenants(): Promise<Tenant[]> {
  const response = await fetch(`${APP_BASE_PATH}/api/tenants`, {
    credentials: "same-origin",
  });
  if (!response.ok) throw new Error();
  const body = (await response.json()) as { tenants?: Tenant[] };
  return body.tenants ?? [];
}
export function useTenantManagement(enabled: boolean) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [trackedEnabled, setTrackedEnabled] = useState(enabled);
  if (trackedEnabled !== enabled) {
    setTrackedEnabled(enabled);
    if (enabled) setLoading(true);
  }
  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      setTenants(await requestTenants());
    } catch {
      setError("テナントを読み込めませんでした");
    } finally {
      setLoading(false);
    }
  }, [enabled]);
  useEffect(() => {
    if (!enabled) return;
    requestTenants()
      .then((next) => setTenants(next))
      .catch(() => setError("テナントを読み込めませんでした"))
      .finally(() => setLoading(false));
  }, [enabled]);
  const create = async (name: string) => {
    try {
      const response = await fetch(`${APP_BASE_PATH}/api/tenants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ name }),
      });
      if (!response.ok) {
        setError("テナントを追加できませんでした");
        return false;
      }
      await reload();
      return true;
    } catch {
      setError("通信に失敗しました。時間をおいて再度お試しください");
      return false;
    }
  };
  return { tenants, loading, error, create };
}
