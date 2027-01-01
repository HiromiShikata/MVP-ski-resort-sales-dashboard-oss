import { maxDisplayNameLength } from "../../../../domain/account/account-issuance";
import { createCsvSampleUrl } from "../../../../shared/csv-sample-url";
import { CsvImportGuide, type CsvColumn } from "../../../components/csv-import/CsvImportGuide";
import { accountCsvHeader } from "../../domain/account-csv";
import { japaneseDateOfInstant } from "../../../../shared/business-date";
import { useState } from "react";
export type AccountIssuanceRole = {
  id: string;
  name: string;
  kind?: string;
  facilityScope?: "all" | "assigned";
};
export type AccountIssuanceFacility = { id: string; name: string };
export type IssuedAccount = {
  loginId: string;
  displayName: string;
  roleId: string;
  roleName: string;
  facilityIds: string[];
  createdAt: string;
};
export type AccountIssuanceResult = {
  loginId: string;
  ok: boolean;
  message: string;
};
export type AccountIssuanceRecord = {
  loginId: string;
  initialPassword: string;
};
export type AccountIssuanceInput = {
  loginId: string;
  displayName: string;
  roleId: string;
  facilityIds: string[];
};
export type AccountIssuanceViewModel = {
  accounts: IssuedAccount[];
  roles: AccountIssuanceRole[];
  facilities: AccountIssuanceFacility[];
  loading: boolean;
  error: string | null;
  issued: AccountIssuanceRecord[];
  csvResults: AccountIssuanceResult[];
  issue: (input: AccountIssuanceInput) => Promise<boolean>;
  importCsv: (text: string) => Promise<void>;
  clearIssued: () => void;
};
export type AccountIssuanceViewProps = Partial<AccountIssuanceViewModel> & {
  tenants?: readonly { id: string; name: string }[];
  tenantId?: string | null;
  onTenantChange?: (tenantId: string) => void;
  roleNames?: readonly string[];
  view?: unknown;
  unassignedSection?: React.ReactNode;
  registrationGuidanceReleased?: boolean;
};
const registeredNames = (items: readonly { name: string }[]) =>
  items.length === 0 ? "" : `（${items.map((item) => item.name).join("・")}）`;

const accountCsvColumns = (
  roles: readonly AccountIssuanceRole[],
  facilities: readonly AccountIssuanceFacility[],
): readonly CsvColumn[] => [
  { name: "loginId", meaning: "ログインID", format: "英数字・_・- の3〜32文字。登録済みのログインIDは使えません" },
  { name: "displayName", meaning: "氏名", format: `1〜${maxDisplayNameLength}文字` },
  { name: "roleName", meaning: "ロール", format: `登録されているロール名${registeredNames(roles)}` },
  { name: "facilityNames", meaning: "担当施設", format: `登録されている施設名${registeredNames(facilities)}。複数は ; で区切る。空欄可` },
];

export function AccountIssuanceView({
  accounts = [],
  roles = [],
  facilities = [],
  loading = false,
  error = null,
  issued = [],
  csvResults = [],
  issue = async () => false,
  importCsv = async () => undefined,
  clearIssued = () => undefined,
  tenants = [],
  tenantId = null,
  onTenantChange,
  unassignedSection = null,
  registrationGuidanceReleased = false,
}: AccountIssuanceViewProps) {
  const [loginId, setLoginId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [roleId, setRoleId] = useState("");
  const [facilityIds, setFacilityIds] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const role = roles.find((item) => item.id === roleId);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!consent) return;
    await issue({ loginId, displayName, roleId, facilityIds });
    setLoginId("");
    setDisplayName("");
    setConsent(false);
  };
  return (
    <section className="grid min-w-0 gap-5 text-[#1B2A41]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">アカウント発行</h2>
        {tenants.length > 0 && (
          <select
            aria-label="テナント"
            value={tenantId ?? ""}
            onChange={(event) => onTenantChange?.(event.target.value)}
            className="h-10 rounded-md border px-3"
          >
            {tenants.map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {unassignedSection}
      {error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      <div className="grid gap-5 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
        <div className="rounded-lg border bg-white p-5 shadow-xs">
          <h3 className="mb-4 text-lg font-semibold">アカウントを発行</h3>
          <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
            <label className="grid gap-1 text-sm">
              ログインID
              <input
                required
                value={loginId}
                onChange={(event) => setLoginId(event.target.value)}
                className="h-10 rounded-md border px-3"
              />
            </label>
            <label className="grid gap-1 text-sm">
              氏名
              <input
                required
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className="h-10 rounded-md border px-3"
              />
            </label>
            <label className="grid gap-1 text-sm">
              ロール
              <select
                required
                value={roleId}
                onChange={(event) => {
                  setRoleId(event.target.value);
                  setFacilityIds([]);
                }}
                className="h-10 rounded-md border px-3"
              >
                <option value="">選択してください</option>
                {roles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            {role?.facilityScope === "assigned" && (
              <fieldset className="grid gap-2 text-sm">
                <legend>担当施設</legend>
                {facilities.length === 0 ? (
                  <p className="text-gray-500">登録済みの施設がありません</p>
                ) : (
                  facilities.map((facility) => (
                    <label
                      key={facility.id}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="checkbox"
                        checked={facilityIds.includes(facility.id)}
                        onChange={(event) =>
                          setFacilityIds((current) =>
                            event.target.checked
                              ? [...current, facility.id]
                              : current.filter((id) => id !== facility.id),
                          )
                        }
                      />
                      {facility.name}
                    </label>
                  ))
                )}
              </fieldset>
            )}
            <p className="text-xs text-gray-600">
              氏名とログインIDはログインと権限管理のために使います
            </p>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              利用目的に同意を得ています
            </label>
            <button
              type="submit"
              disabled={!consent}
              className="h-10 rounded-md bg-[#2F5E9E] px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              発行
            </button>
          </form>
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
          <div className="rounded-lg border bg-white p-5 shadow-xs">
            <h3 className="mb-3 text-lg font-semibold">初期パスワード</h3>
            {issued.length > 0 && !registrationGuidanceReleased ? (
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded bg-slate-100 px-3 py-2">{issued[0].initialPassword}</code>
                <button type="button" onClick={() => void navigator.clipboard?.writeText(issued[0].initialPassword)} className="rounded-md border px-3 py-2 text-sm">コピー</button>
                <button type="button" onClick={clearIssued} className="rounded-md border px-3 py-2 text-sm">閉じる</button>
              </div>
            ) : issued.length > 0 ? (
              <div className="grid min-w-0 gap-3">
                <div className="min-w-0 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b text-gray-600">
                        <th className="py-2">ログインID</th>
                        <th className="whitespace-nowrap py-2">初期パスワード</th>
                        <th className="whitespace-nowrap py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {issued.map((account) => (
                        <tr key={account.loginId} className="border-b">
                          <td className="break-all py-2">{account.loginId}</td>
                          <td className="whitespace-nowrap py-2 font-mono text-xs">
                            {account.initialPassword}
                          </td>
                          <td className="whitespace-nowrap py-2 text-right">
                            <button
                              type="button"
                              aria-label={`${account.loginId}の初期パスワードをコピー`}
                              onClick={() =>
                                void navigator.clipboard?.writeText(account.initialPassword)
                              }
                              className="rounded-md border px-3 py-2 text-sm"
                            >
                              コピー
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void navigator.clipboard?.writeText(
                        issued
                          .map((account) => `${account.loginId}\t${account.initialPassword}`)
                          .join("\n"),
                      )
                    }
                    className="rounded-md border px-3 py-2 text-sm"
                  >
                    すべてコピー
                  </button>
                  <button
                    type="button"
                    onClick={clearIssued}
                    className="rounded-md border px-3 py-2 text-sm"
                  >
                    閉じる
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">1回だけ表示されます</p>
            )}
          </div>
          {!registrationGuidanceReleased && (
            <div className="rounded-lg border bg-white p-5 shadow-xs">
              <h3 className="mb-3 text-lg font-semibold">CSVで発行</h3>
              <input type="file" accept=".csv,text/csv" className="w-full min-w-0 max-w-full" onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void file.text().then(importCsv);
              }} />
              {csvResults.length > 0 && <ul className="mt-3 grid gap-1 text-sm">
                {csvResults.map((result, index) => <li key={`${result.loginId}-${index}`} className={result.ok ? "text-green-700" : "text-red-700"}>{result.loginId || "CSV"}: {result.message}</li>)}
              </ul>}
            </div>
          )}
        </div>
      </div>
      {registrationGuidanceReleased && <div className="min-w-0 rounded-lg border bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-lg font-semibold">CSVで発行</h3>
        <CsvImportGuide
          description="1行目は見出しで、次の順に書きます。1行が1アカウントです。値にカンマは使えません。"
          columns={accountCsvColumns(roles, facilities)}
          header={accountCsvHeader}
          sampleCsvUrl={createCsvSampleUrl(accountCsvHeader)}
          sampleFileName="account-sample.csv"
          sampleLabel="見本のCSVをダウンロード"
          onFileChange={(file) => (file ? file.text().then(importCsv) : undefined)}
        />
        {csvResults.length > 0 && (
          <ul className="mt-3 grid gap-1 text-sm">
            {csvResults.map((result, index) => (
              <li
                key={`${result.loginId}-${index}`}
                className={result.ok ? "text-green-700" : "text-red-700"}
              >
                {result.loginId || "CSV"}: {result.message}
              </li>
            ))}
          </ul>
        )}
      </div>}
      <div className="overflow-x-auto rounded-lg border bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-lg font-semibold">発行したアカウント</h3>
        <table className="w-full whitespace-nowrap text-left text-sm">
          <thead>
            <tr className="border-b text-gray-600">
              <th className="py-2">ログインID</th>
              <th>氏名</th>
              <th>ロール</th>
              <th>担当施設</th>
              <th>発行日</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="py-5 text-center">
                  読み込み中
                </td>
              </tr>
            ) : accounts.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-5 text-center text-gray-500">
                  発行したアカウントはありません
                </td>
              </tr>
            ) : (
              accounts.map((account) => (
                <tr key={account.loginId} className="border-b">
                  <td className="py-2">{account.loginId}</td>
                  <td>{account.displayName}</td>
                  <td>{account.roleName}</td>
                  <td>
                    {account.facilityIds
                      .map(
                        (id) =>
                          facilities.find((facility) => facility.id === id)
                            ?.name,
                      )
                      .filter(Boolean)
                      .join("、") || "—"}
                  </td>
                  <td>{registrationGuidanceReleased ? japaneseDateOfInstant(account.createdAt) : account.createdAt.slice(0, 10)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
