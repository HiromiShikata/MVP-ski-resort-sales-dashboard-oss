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
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="cursor-pointer rounded border border-[#BDBFC3] bg-white px-3 py-1">
          CSVファイルを選ぶ
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setFile(event.target.files?.[0] ?? null)
            }
          />
        </label>
        <span>{file ? file.name : "未選択"}</span>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={!file}
          className="rounded border border-[#1B2A41] bg-[#1B2A41] px-3 py-1 text-white disabled:opacity-40"
        >
          CSVを取り込む
        </button>
      </div>
      {errors.length > 0 && (
        <div>
          <table className="w-full text-sm">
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
