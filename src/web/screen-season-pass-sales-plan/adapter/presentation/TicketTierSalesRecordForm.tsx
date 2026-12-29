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
  ["価格", "priceYen"],
  ["特典", "perks"],
  ["販売枚数", "ticketCount"],
  ["販売数の上限", "quantityLimit"],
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
  const submit = async (event: FormEvent) => {
    event.preventDefault();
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
  };
  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="grid gap-2 sm:grid-cols-2"
    >
      {fields.map(([label, key]) => (
        <label key={key} className="grid gap-1 text-sm">
          {label}
          <input
            required={key !== "perks" && key !== "quantityLimit"}
            type={
              key === "saleDate"
                ? "date"
                : key === "priceYen" ||
                    key === "ticketCount" ||
                    key === "quantityLimit"
                  ? "number"
                  : "text"
            }
            value={values[key]}
            onChange={(event) =>
              setValues({ ...values, [key]: event.target.value })
            }
          />
        </label>
      ))}
      <button type="submit">販売記録を追加</button>
    </form>
  );
}
