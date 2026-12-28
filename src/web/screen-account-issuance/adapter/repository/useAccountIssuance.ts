import { useCallback, useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { parseAccountCsv } from "../../domain/account-csv";
type Role = {
  id: string;
  name: string;
  kind?: string;
  facilityScope?: "all" | "assigned";
};
type Facility = { id: string; name: string };
type Account = {
  loginId: string;
  displayName: string;
  roleId: string;
  roleName: string;
  facilityIds: string[];
  createdAt: string;
};
type Result = { loginId: string; ok: boolean; message: string };
const message = (fallback: string, body: unknown) => {
  const value = body as { messages?: unknown };
  return Array.isArray(value?.messages) ? value.messages.join("、") : fallback;
};
export function useAccountIssuance(tenantId: string | null) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<{
    loginId: string;
    initialPassword: string;
  } | null>(null);
  const [csvResults, setCsvResults] = useState<Result[]>([]);
  const query =
    tenantId === null ? "" : `?tenantId=${encodeURIComponent(tenantId)}`;
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const responses = await Promise.all([
        fetch(`${APP_BASE_PATH}/api/accounts${query}`, {
          credentials: "same-origin",
        }),
        fetch(`${APP_BASE_PATH}/api/roles${query}`, {
          credentials: "same-origin",
        }),
        fetch(`${APP_BASE_PATH}/api/facilities${query}`, {
          credentials: "same-origin",
        }),
      ]);
      if (responses.some((response) => !response.ok))
        throw new Error("読み込めませんでした");
      const bodies = await Promise.all(
        responses.map((response) => response.json() as Promise<unknown>),
      );
      const accountItems = (bodies[0] as { accounts?: unknown }).accounts;
      setAccounts(
        Array.isArray(accountItems)
          ? accountItems.map((account) => {
              const value = account as Partial<Account>;
              return {
                loginId: value.loginId ?? "",
                displayName: value.displayName ?? "",
                roleId: value.roleId ?? "",
                roleName: value.roleName ?? "",
                facilityIds: Array.isArray(value.facilityIds)
                  ? value.facilityIds
                  : [],
                createdAt: value.createdAt ?? "",
              };
            })
          : [],
      );
      setRoles((bodies[1] as { roles?: Role[] }).roles ?? []);
      setFacilities(
        (bodies[2] as { facilities?: Facility[] }).facilities ?? [],
      );
    } catch {
      setError("アカウント情報を読み込めませんでした");
    } finally {
      setLoading(false);
    }
  }, [query]);
  useEffect(() => {
    void load();
  }, [load]);
  const issue = async (input: {
    loginId: string;
    displayName: string;
    roleId: string;
    facilityIds: string[];
  }) => {
    try {
      const response = await fetch(`${APP_BASE_PATH}/api/accounts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          ...(tenantId === null ? {} : { tenantId }),
          ...input,
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        initialPassword?: string;
      } | null;
      if (!response.ok) {
        setError(message("アカウントを発行できませんでした", body));
        return false;
      }
      setIssued({
        loginId: input.loginId,
        initialPassword: body?.initialPassword ?? "",
      });
      await load();
      return true;
    } catch {
      setError("通信に失敗しました。時間をおいて再度お試しください");
      return false;
    }
  };
  const importCsv = async (text: string) => {
    const parsed = parseAccountCsv(text);
    if (parsed.errors.length) {
      setCsvResults([
        { loginId: "", ok: false, message: parsed.errors.join("、") },
      ]);
      return;
    }
    const results: Result[] = [];
    for (const row of parsed.rows) {
      const role = roles.find((item) => item.name === row.roleName);
      const selected = row.facilityNames.map((name) =>
        facilities.find((item) => item.name === name),
      );
      if (!role) {
        results.push({
          loginId: row.loginId,
          ok: false,
          message: `ロール「${row.roleName}」が見つかりません`,
        });
        continue;
      }
      if (selected.some((facility) => facility === undefined)) {
        results.push({
          loginId: row.loginId,
          ok: false,
          message: "登録されていない施設が含まれています",
        });
        continue;
      }
      const ok = await issue({
        loginId: row.loginId,
        displayName: row.displayName,
        roleId: role.id,
        facilityIds: selected.map((facility) => facility!.id),
      });
      results.push({
        loginId: row.loginId,
        ok,
        message: ok ? "登録しました" : (error ?? "登録できませんでした"),
      });
    }
    setCsvResults(results);
  };
  return {
    accounts,
    roles,
    facilities,
    loading,
    error,
    issued,
    csvResults,
    issue,
    importCsv,
    clearIssued: () => setIssued(null),
    reload: load,
  };
}
