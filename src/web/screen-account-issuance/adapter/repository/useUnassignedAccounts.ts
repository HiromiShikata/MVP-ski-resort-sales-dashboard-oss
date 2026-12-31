import { useCallback, useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";

export type UnassignedAccount = { id: string; loginId: string; displayName: string };

export type UnassignedAccountAssignment = { userId: string; roleId: string; facilityIds: string[] };

const assignmentErrorFallback = "所属を割り当てられませんでした";

const loadErrorMessage = "所属のないアカウントを読み込めませんでした";

const messageOf = (body: unknown): string => {
  const value = body as { messages?: unknown };
  return Array.isArray(value?.messages) ? value.messages.join("、") : assignmentErrorFallback;
};

async function requestUnassignedAccounts(): Promise<UnassignedAccount[]> {
  const response = await fetch(`${APP_BASE_PATH}/api/accounts/unassigned`, { credentials: "same-origin" });
  if (response.status === 403) return [];
  const body = (await response.json().catch(() => null)) as { accounts?: UnassignedAccount[] } | null;
  if (!response.ok) throw new Error("読み込めませんでした");
  return Array.isArray(body?.accounts) ? body.accounts : [];
}

export function useUnassignedAccounts(tenantId: string | null, onAssigned: () => void) {
  const [accounts, setAccounts] = useState<UnassignedAccount[]>([]);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      setAccounts(await requestUnassignedAccounts());
    } catch {
      setError(loadErrorMessage);
    }
  }, []);
  useEffect(() => {
    if (tenantId === null) return;
    requestUnassignedAccounts()
      .then((next) => setAccounts(next))
      .catch(() => setError(loadErrorMessage));
  }, [tenantId]);
  const assign = async (input: UnassignedAccountAssignment) => {
    if (tenantId === null) return;
    setError(null);
    try {
      const response = await fetch(`${APP_BASE_PATH}/api/accounts/${encodeURIComponent(input.userId)}/assignment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ tenantId, roleId: input.roleId, facilityIds: input.facilityIds }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(messageOf(body));
        return;
      }
    } catch {
      setError("通信に失敗しました。時間をおいて再度お試しください");
      return;
    }
    onAssigned();
    await load();
  };
  return { accounts, error, assign };
}
