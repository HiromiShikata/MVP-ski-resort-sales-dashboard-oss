import { useState, type ChangeEvent } from "react";
type CsvError = { line: number; reason: string };
export type TicketTierSalesRecordCsvFormProps = {
  errors: readonly CsvError[];
  onSubmit: (csv: string) => Promise<void>;
};
export function TicketTierSalesRecordCsvForm({
  errors,
  onSubmit,
}: TicketTierSalesRecordCsvFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const submit = async () => {
    if (file) await onSubmit(await file.text());
  };
  return (
    <div className="space-y-2">
      <input
        type="file"
        accept=".csv,text/csv"
        onChange={(event: ChangeEvent<HTMLInputElement>) =>
          setFile(event.target.files?.[0] ?? null)
        }
      />
      <button type="button" onClick={() => void submit()} disabled={!file}>
        CSVを取り込む
      </button>
      {errors.length > 0 && (
        <div className="overflow-x-auto">
          <table className="min-w-[420px] text-sm">
            <thead>
              <tr>
                <th>行</th>
                <th>理由</th>
              </tr>
            </thead>
            <tbody>
              {errors.map((error, index) => (
                <tr key={`${error.line}-${index}`}>
                  <td>{error.line}</td>
                  <td>{error.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
