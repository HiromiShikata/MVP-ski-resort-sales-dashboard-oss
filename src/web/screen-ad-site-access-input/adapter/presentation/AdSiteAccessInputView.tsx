import { japaneseDateOfInstant } from "../../../../shared/business-date";
import type { AdSiteAccessRecord } from "../../../../domain/ad-site-access/ad-site-access";
import type { WebFacility } from "../../../domain/facility";
import { findFacilityName } from "../../../domain/facility";

const numberFormat = new Intl.NumberFormat("ja-JP");
const channelNames: Record<string, string> = {
  google: "Google 広告",
  yahoo: "Yahoo!広告",
  meta: "Meta",
  line: "LINE",
  flyer: "チラシ",
  organic: "広告以外",
};

type AdSiteAccessInputViewProps = {
  facilityId: string;
  recordDate: string;
  channel?: "google" | "yahoo" | "meta" | "line" | "flyer" | "organic";
  adCostYen: string;
  impressionCount: string;
  clickCount: string;
  siteSessionCount: string;
  advancePurchaseCount?: string;
  facilities: readonly WebFacility[];
  records: readonly AdSiteAccessRecord[];
  submitting: boolean;
  error: string | null;
  onFacilityChange: (value: string) => void;
  onRecordDateChange: (value: string) => void;
  onChannelChange?: (value: "google" | "yahoo" | "meta" | "line" | "flyer" | "organic") => void;
  onAdCostYenChange: (value: string) => void;
  onImpressionCountChange: (value: string) => void;
  onClickCountChange: (value: string) => void;
  onSiteSessionCountChange: (value: string) => void;
  onAdvancePurchaseCountChange?: (value: string) => void;
  onCancel?: () => void;
  onSubmit: () => Promise<void>;
  registrationGuidanceReleased?: boolean;
};

export function AdSiteAccessInputView({
  facilityId,
  recordDate,
  channel,
  adCostYen,
  impressionCount,
  clickCount,
  siteSessionCount,
  advancePurchaseCount = "",
  facilities,
  records,
  submitting,
  error,
  onFacilityChange,
  onRecordDateChange,
  onChannelChange,
  onAdCostYenChange,
  onImpressionCountChange,
  onClickCountChange,
  onSiteSessionCountChange,
  onAdvancePurchaseCountChange = () => undefined,
  onCancel = () => undefined,
  onSubmit,
  registrationGuidanceReleased = false,
}: AdSiteAccessInputViewProps) {
  const selectedChannel = channel ?? "google";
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
  ].filter((field) => selectedChannel !== "organic" || field.label === "サイトのアクセス数");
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
          経路
          <select required value={selectedChannel} onChange={(event) => onChannelChange?.(event.target.value as typeof selectedChannel)} className="h-10 w-full min-w-0 rounded-md border px-3">
            <option value="google">Google 広告</option>
            <option value="yahoo">Yahoo!広告</option>
            <option value="meta">Meta</option>
            <option value="line">LINE</option>
            <option value="flyer">チラシ</option>
            <option value="organic">広告以外</option>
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
        {selectedChannel !== "organic" && (
          <label className="grid gap-1 text-sm">
            前売り購入（件）
            <input
              min="0"
              type="number"
              value={advancePurchaseCount}
              onChange={(event) => onAdvancePurchaseCountChange(event.target.value)}
              className="h-10 w-full min-w-0 rounded-md border px-3"
            />
          </label>
        )}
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
              <th className="px-2">日付</th>
              <th className="px-2">経路</th>
              <th className="px-2">広告費</th>
              <th className="px-2">表示回数</th>
              <th className="px-2">クリック数</th>
              <th className="px-2">サイトのアクセス数</th>
              <th className="px-2">前売り購入（件）</th>
              <th className="px-2">登録日</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-2 py-4 text-center text-[#565960]">
                  —
                </td>
              </tr>
            ) : (
              records.map((record) => (
                <tr key={record.id} className="border-b">
                  <td className="py-2">
                    {findFacilityName(facilities, record.facilityId)}
                  </td>
                  <td className="px-2">{record.recordDate}</td>
                  <td className="px-2">{channelNames[record.channel ?? ""] ?? record.channel ?? "—"}</td>
                  <td className="px-2">{record.adCostYen === null ? "—" : numberFormat.format(record.adCostYen)}</td>
                  <td className="px-2">{record.impressionCount === null ? "—" : numberFormat.format(record.impressionCount)}</td>
                  <td className="px-2">{record.clickCount === null ? "—" : numberFormat.format(record.clickCount)}</td>
                  <td className="px-2">{numberFormat.format(record.siteSessionCount)}</td>
                  <td className="px-2">{record.advancePurchaseCount == null ? "—" : numberFormat.format(record.advancePurchaseCount)}</td>
                  <td className="px-2">{registrationGuidanceReleased ? japaneseDateOfInstant(record.createdAtIso) : record.createdAtIso.slice(0, 10)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
