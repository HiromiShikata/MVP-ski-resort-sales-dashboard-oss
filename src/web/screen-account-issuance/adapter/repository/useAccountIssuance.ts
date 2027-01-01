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
  return Array.isArray(value?.messages) && value.messages.length > 0
    ? value.messages.join("、")
    : fallback;
};
async function requestAccountIssuanceData(query: string): Promise<{
  accounts: Account[];
  roles: Role[];
  facilities: Facility[];
}> {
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
  return {
    accounts: Array.isArray(accountItems)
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
    roles: (bodies[1] as { roles?: Role[] }).roles ?? [],
    facilities: (bodies[2] as { facilities?: Facility[] }).facilities ?? [],
  };
}
export function useAccountIssuance(tenantId: string | null) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<{
    loginId: string;
    initialPassword: string;
  }[]>([]);
  const [csvResults, setCsvResults] = useState<Result[]>([]);
  const query =
    tenantId === null ? "" : `?tenantId=${encodeURIComponent(tenantId)}`;
  const [trackedQuery, setTrackedQuery] = useState(query);
  if (trackedQuery !== query) {
    setTrackedQuery(query);
    setLoading(true);
  }
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const data = await requestAccountIssuanceData(query);
      setAccounts(data.accounts);
      setRoles(data.roles);
      setFacilities(data.facilities);
      setError(null);
    } catch {
      setError("アカウント情報を読み込めませんでした");
    } finally {
      setLoading(false);
    }
  }, [query]);
  useEffect(() => {
    requestAccountIssuanceData(query)
      .then((data) => {
        setAccounts(data.accounts);
        setRoles(data.roles);
        setFacilities(data.facilities);
        setError(null);
      })
      .catch(() => setError("アカウント情報を読み込めませんでした"))
      .finally(() => setLoading(false));
  }, [query]);
  const issueAccount = async (
    input: {
      loginId: string;
      displayName: string;
      roleId: string;
      facilityIds: string[];
    },
    reloadAccounts: boolean,
    setScreenError: boolean,
    failureMessage = "アカウントを発行できませんでした",
  ) => {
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
        messages?: unknown;
      } | null;
      if (!response.ok) {
        const resultMessage = message(failureMessage, body);
        if (setScreenError) setError(resultMessage);
        return { ok: false, message: resultMessage };
      }
      setIssued((current) => [...current, {
        loginId: input.loginId,
        initialPassword: body?.initialPassword ?? "",
      }]);
      if (reloadAccounts) await reload();
      return { ok: true, message: "登録しました" };
    } catch {
      const failureMessage = "通信に失敗しました。時間をおいて再度お試しください";
      if (setScreenError) setError(failureMessage);
      return { ok: false, message: failureMessage };
    }
  };
  const issue = async (input: {
    loginId: string;
    displayName: string;
    roleId: string;
    facilityIds: string[];
  }) => (await issueAccount(input, true, true)).ok;
  const importCsv = async (text: string) => {
    setError(null);
    const parsed = parseAccountCsv(text);
    if (parsed.errors.length) {
      setCsvResults([
        { loginId: "", ok: false, message: parsed.errors.join("、") },
      ]);
      return;
    }
    const results: Result[] = [];
    let accountIssued = false;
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
      const result = await issueAccount({
        loginId: row.loginId,
        displayName: row.displayName,
        roleId: role.id,
        facilityIds: selected.map((facility) => facility!.id),
      }, false, false, "登録できませんでした");
      accountIssued ||= result.ok;
      results.push({
        loginId: row.loginId,
        ok: result.ok,
        message: result.message,
      });
    }
    if (accountIssued) await reload();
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
    clearIssued: () => setIssued([]),
    reload,
  };
}
