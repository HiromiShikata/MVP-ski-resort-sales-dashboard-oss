import { japaneseDateOfInstant } from "../../../../shared/business-date";
import type {
  AdvanceTicketRecord,
  AdvanceTicketType,
} from "../../../../domain/advance-ticket/advance-ticket";
import type { WebFacility } from "../../../domain/facility";
import { findFacilityName } from "../../../domain/facility";

const ticketTypes: readonly { id: AdvanceTicketType; name: string }[] = [
  { id: "full_day", name: "一日券" },
  { id: "half_day", name: "半日券" },
  { id: "multi_day", name: "複数日券" },
  { id: "season_pass", name: "シーズン券" },
];
const yen = new Intl.NumberFormat("ja-JP");

type AdvanceTicketInputViewProps = {
  facilityId: string;
  purchaseDate: string;
  usageDate: string;
  ticketType: AdvanceTicketType;
  ticketCount: string;
  amountYen: string;
  facilities: readonly WebFacility[];
  records: readonly AdvanceTicketRecord[];
  submitting: boolean;
  error: string | null;
  onFacilityChange: (value: string) => void;
  onPurchaseDateChange: (value: string) => void;
  onUsageDateChange: (value: string) => void;
  onTicketTypeChange: (value: AdvanceTicketType) => void;
  onTicketCountChange: (value: string) => void;
  onAmountYenChange: (value: string) => void;
  onCancel?: () => void;
  onSubmit: () => Promise<void>;
  registrationGuidanceReleased?: boolean;
};

export function AdvanceTicketInputView({
  facilityId,
  purchaseDate,
  usageDate,
  ticketType,
  ticketCount,
  amountYen,
  facilities,
  records,
  submitting,
  error,
  onFacilityChange,
  onPurchaseDateChange,
  onUsageDateChange,
  onTicketTypeChange,
  onTicketCountChange,
  onAmountYenChange,
  onCancel = () => undefined,
  onSubmit,
  registrationGuidanceReleased = false,
}: AdvanceTicketInputViewProps) {
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5">
      <h2 className="text-2xl font-bold">前売り券を登録</h2>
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
          購入日
          <input
            required
            type="date"
            value={purchaseDate}
            onChange={(event) => onPurchaseDateChange(event.target.value)}
            className="h-10 w-full min-w-0 rounded-md border px-3"
          />
        </label>
        <label className="grid gap-1 text-sm">
          利用日
          <input
            required
            type="date"
            value={usageDate}
            onChange={(event) => onUsageDateChange(event.target.value)}
            className="h-10 w-full min-w-0 rounded-md border px-3"
          />
        </label>
        <label className="grid gap-1 text-sm">
          券の種類
          <select
            value={ticketType}
            onChange={(event) =>
              onTicketTypeChange(event.target.value as AdvanceTicketType)
            }
            className="h-10 w-full min-w-0 rounded-md border px-3"
          >
            {ticketTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          枚数
          <input
            required
            min="1"
            type="number"
            value={ticketCount}
            onChange={(event) => onTicketCountChange(event.target.value)}
            className="h-10 w-full min-w-0 rounded-md border px-3"
          />
        </label>
        <label className="grid gap-1 text-sm">
          金額（円）
          <input
            required
            min="0"
            type="number"
            value={amountYen}
            onChange={(event) => onAmountYenChange(event.target.value)}
            className="h-10 w-full min-w-0 rounded-md border px-3"
          />
        </label>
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
        <h3 className="font-bold">登録済みの前売り券</h3>
        <table className="mt-3 w-full whitespace-nowrap text-left text-sm">
          <thead>
            <tr className="border-b text-[#565960]">
              <th className="py-2">施設</th>
              <th>購入日</th>
              <th>利用日</th>
              <th>券の種類</th>
              <th>枚数</th>
              <th>金額</th>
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
                  <td>{record.purchaseDate}</td>
                  <td>{record.usageDate}</td>
                  <td>
                    {ticketTypes.find((type) => type.id === record.ticketType)
                      ?.name ?? "—"}
                  </td>
                  <td>{record.ticketCount}</td>
                  <td>{yen.format(record.amountYen)}</td>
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
