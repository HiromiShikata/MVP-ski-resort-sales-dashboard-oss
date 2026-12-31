import { useState, type FormEvent } from "react";
import type { TicketType } from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-record";
type Input = {
  facilityId: string;
  ticketType: TicketType;
  season: string;
  tierName: string;
  saleDate: string;
  priceYen: number;
  perks: string;
  ticketCount: number;
  quantityLimit: number | null;
};
export type TicketTierSalesRecordFormProps = {
  facilityId: string;
  ticketType: TicketType;
  onSubmit: (record: Input) => Promise<void>;
};
const fields = [
  ["シーズン", "season"],
  ["段階", "tierName"],
  ["販売日", "saleDate"],
  ["価格（円）", "priceYen"],
  ["特典", "perks"],
  ["販売枚数（枚）", "ticketCount"],
  ["販売数の上限（枚）", "quantityLimit"],
] as const;
export function TicketTierSalesRecordForm({
  facilityId,
  ticketType,
  onSubmit,
}: TicketTierSalesRecordFormProps) {
  const [values, setValues] = useState<Record<string, string>>({
    season: "",
    tierName: "",
    saleDate: "",
    priceYen: "",
    perks: "",
    ticketCount: "",
    quantityLimit: "",
  });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await onSubmit({
        facilityId,
        ticketType,
        season: values.season,
        tierName: values.tierName,
        saleDate: values.saleDate,
        priceYen: Number(values.priceYen),
        perks: values.perks,
        ticketCount: Number(values.ticketCount),
        quantityLimit:
          values.quantityLimit === "" ? null : Number(values.quantityLimit),
      });
      setSubmitError(null);
    } catch (caught) {
      setSubmitError(caught instanceof Error ? caught.message : "販売記録を保存できません");
    }
  };
  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="grid gap-2 sm:grid-cols-2"
    >
      {submitError !== null && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">
          {submitError}
        </p>
      )}
      {fields.map(([label, key]) => (
        <label key={key} className="grid gap-1 text-sm">
          {label}
          <input
            className="w-full rounded border border-[#BDBFC3] bg-white px-2 py-1"
            required={key !== "perks" && key !== "quantityLimit"}
            type={
              key === "priceYen" ||
              key === "ticketCount" ||
              key === "quantityLimit"
                ? "number"
                : "text"
            }
            inputMode={
              key === "priceYen" ||
              key === "ticketCount" ||
              key === "quantityLimit"
                ? "numeric"
                : undefined
            }
            placeholder={key === "saleDate" ? "例 2026-10-01" : undefined}
            pattern={key === "saleDate" ? "\\d{4}-\\d{2}-\\d{2}" : undefined}
            value={values[key]}
            onChange={(event) =>
              setValues({ ...values, [key]: event.target.value })
            }
          />
        </label>
      ))}
      <button
        type="submit"
        className="justify-self-start rounded border border-[#1B2A41] bg-[#1B2A41] px-3 py-1 text-sm text-white"
      >
        販売記録を追加
      </button>
    </form>
  );
}
