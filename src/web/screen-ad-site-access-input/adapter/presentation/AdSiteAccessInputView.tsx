import { japaneseDateOfInstant } from "../../../../shared/business-date";
import type { AdSiteAccessRecord } from "../../../../domain/ad-site-access/ad-site-access";
import type { WebFacility } from "../../../domain/facility";
import { findFacilityName } from "../../../domain/facility";

const numberFormat = new Intl.NumberFormat("ja-JP");

type AdSiteAccessInputViewProps = {
  facilityId: string;
  recordDate: string;
  adCostYen: string;
  impressionCount: string;
  clickCount: string;
  siteSessionCount: string;
  facilities: readonly WebFacility[];
  records: readonly AdSiteAccessRecord[];
  submitting: boolean;
  error: string | null;
  onFacilityChange: (value: string) => void;
  onRecordDateChange: (value: string) => void;
  onAdCostYenChange: (value: string) => void;
  onImpressionCountChange: (value: string) => void;
  onClickCountChange: (value: string) => void;
  onSiteSessionCountChange: (value: string) => void;
  onCancel?: () => void;
  onSubmit: () => Promise<void>;
  registrationGuidanceReleased?: boolean;
};

export function AdSiteAccessInputView({
  facilityId,
  recordDate,
  adCostYen,
  impressionCount,
  clickCount,
  siteSessionCount,
  facilities,
  records,
  submitting,
  error,
  onFacilityChange,
  onRecordDateChange,
  onAdCostYenChange,
  onImpressionCountChange,
  onClickCountChange,
  onSiteSessionCountChange,
  onCancel = () => undefined,
  onSubmit,
  registrationGuidanceReleased = false,
}: AdSiteAccessInputViewProps) {
  const fields = [
    { label: "広告費（円）", value: adCostYen, change: onAdCostYenChange },
    {
      label: "表示回数",
      value: impressionCount,
      change: onImpressionCountChange,
    },
    { label: "クリック数", value: clickCount, change: onClickCountChange },
    {
      label: "サイトのアクセス数",
      value: siteSessionCount,
      change: onSiteSessionCountChange,
    },
  ];
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5">
      <h2 className="text-2xl font-bold">日ごとの広告とサイトアクセスを登録</h2>
      <form
        className="grid min-w-0 gap-4 rounded-lg border bg-white p-5 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void onSubmit();
        }}
      >
        <label className="grid gap-1 text-sm">
          施設
          <select
            required
            value={facilityId}
            onChange={(event) => onFacilityChange(event.target.value)}
            className="h-10 w-full min-w-0 rounded-md border px-3"
          >
            <option value="">選択してください</option>
            {facilities.map((facility) => (
              <option key={facility.id} value={facility.id}>
                {facility.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          日付
          <input
            required
            type="date"
            value={recordDate}
            onChange={(event) => onRecordDateChange(event.target.value)}
            className="h-10 w-full min-w-0 rounded-md border px-3"
          />
        </label>
        {fields.map((field) => (
          <label key={field.label} className="grid gap-1 text-sm">
            {field.label}
            <input
              required
              min="0"
              type="number"
              value={field.value}
              onChange={(event) => field.change(event.target.value)}
              className="h-10 w-full min-w-0 rounded-md border px-3"
            />
          </label>
        ))}
        {error !== null && (
          <p role="alert" className="text-sm text-[#B5473A] sm:col-span-2">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3 sm:col-span-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-md border border-[#2F5E9E] px-5 text-sm font-semibold text-[#2F5E9E]"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="h-10 rounded-md bg-[#2F5E9E] px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            登録
          </button>
        </div>
      </form>
      <div className="overflow-x-auto rounded-lg border bg-white p-5">
        <h3 className="font-bold">登録済みの広告・サイトアクセス</h3>
        <table className="mt-3 w-full whitespace-nowrap text-left text-sm">
          <thead>
            <tr className="border-b text-[#565960]">
              <th className="py-2">施設</th>
              <th>日付</th>
              <th>広告費</th>
              <th>表示回数</th>
              <th>クリック数</th>
              <th>サイトのアクセス数</th>
              <th>登録日</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-4 text-center text-[#565960]">
                  —
                </td>
              </tr>
            ) : (
              records.map((record) => (
                <tr key={record.id} className="border-b">
                  <td className="py-2">
                    {findFacilityName(facilities, record.facilityId)}
                  </td>
                  <td>{record.recordDate}</td>
                  <td>{numberFormat.format(record.adCostYen)}</td>
                  <td>{numberFormat.format(record.impressionCount)}</td>
                  <td>{numberFormat.format(record.clickCount)}</td>
                  <td>{numberFormat.format(record.siteSessionCount)}</td>
                  <td>{registrationGuidanceReleased ? japaneseDateOfInstant(record.createdAtIso) : record.createdAtIso.slice(0, 10)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
