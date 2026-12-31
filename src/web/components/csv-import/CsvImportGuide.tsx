import type { ChangeEvent } from "react";

export type CsvColumn = { name: string; meaning: string; format: string };

export type CsvImportGuideProps = {
  description: string;
  columns: readonly CsvColumn[];
  header: string;
  sampleCsvUrl: string;
  sampleFileName: string;
  sampleLabel: string;
  submitting?: boolean;
  onFileChange: (file: File | undefined) => unknown;
};

const primary = "#2F5E9E";

export function CsvImportGuide({ description, columns, header, sampleCsvUrl, sampleFileName, sampleLabel, submitting = false, onFileChange }: CsvImportGuideProps) {
  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    await onFileChange(file);
  };
  return (
    <>
      <p className="mb-2 text-sm">{description}</p>
      <div className="mb-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr><th className="whitespace-nowrap pb-1 pr-3 font-semibold">見出し</th><th className="whitespace-nowrap pb-1 pr-3 font-semibold">意味</th><th className="pb-1 font-semibold">書き方</th></tr>
          </thead>
          <tbody>
            {columns.map((column) => (
              <tr key={column.name}><td className="whitespace-nowrap pr-3 font-mono">{column.name}</td><td className="whitespace-nowrap pr-3">{column.meaning}</td><td>{column.format}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mb-4 break-all font-mono text-xs">{header}</p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex h-10 cursor-pointer items-center rounded-md px-4 text-sm font-semibold text-white" style={{ backgroundColor: primary, opacity: submitting ? 0.5 : 1 }}>
          CSVファイルを選んで登録
          <input type="file" accept=".csv,text/csv" className="hidden" disabled={submitting} onChange={handleFileChange} />
        </label>
        <a href={sampleCsvUrl} download={sampleFileName} className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-semibold" style={{ borderColor: primary, color: primary }}>{sampleLabel}</a>
      </div>
    </>
  );
}
