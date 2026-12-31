import { useCallback, useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
type Tenant = { id: string; name: string };
export function useTenantManagement(enabled: boolean) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const response = await fetch(`${APP_BASE_PATH}/api/tenants`, {
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error();
      const body = (await response.json()) as { tenants?: Tenant[] };
      setTenants(body.tenants ?? []);
    } catch {
      setError("テナントを読み込めませんでした");
    } finally {
      setLoading(false);
    }
  }, [enabled]);
  useEffect(() => {
    void load();
  }, [load]);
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
      await load();
      return true;
    } catch {
      setError("通信に失敗しました。時間をおいて再度お試しください");
      return false;
    }
  };
  return { tenants, loading, error, create };
}
