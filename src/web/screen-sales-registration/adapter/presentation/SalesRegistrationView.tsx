import type { ChangeEvent, FormEvent } from "react";
import { CsvImportGuide, type CsvColumn } from "../../../components/csv-import/CsvImportGuide";
import { salesCategories, salesCategoryLabels, type SalesCategory } from "../../../../domain/sales-record/sales-record";
import { salesCsvHeader } from "../../../../domain/sales-record/parse-sales-csv";
import type { RegisteredRecord, SalesRegistrationFormValues, SalesRegistrationMessage } from "../../domain/sales-registration";

const colors = { text: "#1B2A41", primary: "#2F5E9E", accent: "#F2C46D", surface: "#F6F7F9", line: "#BDBFC3" };
const numberFormatter = new Intl.NumberFormat("ja-JP");
const salesCsvColumns: readonly CsvColumn[] = [
  { name: "date", meaning: "日付", format: "YYYY-MM-DD" },
  { name: "facility", meaning: "施設の ID", format: "施設の登録で付いた ID" },
  { name: "category", meaning: "区分", format: "lift_ticket・restaurant・shop・parking（またはリフト券・レストラン・ショップ・駐車場）" },
  { name: "sales_yen", meaning: "売上", format: "円の整数" },
  { name: "visitors", meaning: "来場者数", format: "整数。空欄可" },
];

export type SalesRegistrationViewProps = SalesRegistrationFormValues & {
  records: RegisteredRecord[];
  message: SalesRegistrationMessage;
  submitting: boolean;
  loadError: string | null;
  sampleCsvUrl: string;
  onDateChange: (value: string) => void;
  onCategoryChange: (value: SalesCategory) => void;
  onSalesYenChange: (value: string) => void;
  onVisitorCountChange: (value: string) => void;
  onSubmit: (values: SalesRegistrationFormValues) => Promise<void>;
  onFileChange: (file: File | undefined) => Promise<void>;
  registrationGuidanceReleased?: boolean;
};

export function SalesRegistrationView({ date, category, salesYen, visitorCount, records, message, submitting, loadError, sampleCsvUrl, onDateChange, onCategoryChange, onSalesYenChange, onVisitorCountChange, onSubmit, onFileChange, registrationGuidanceReleased = false }: SalesRegistrationViewProps) {
  const inputStyle = { borderColor: colors.line, color: colors.text };
  const inputClass = "h-10 w-full rounded-md border bg-white px-3 text-sm focus:outline-none focus:ring-2";
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); await onSubmit({ date, category, salesYen, visitorCount }); };
  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; event.target.value = ""; await onFileChange(file); };

  return <div className="space-y-6" style={{ color: colors.text }}>
    <section className="rounded-lg border bg-white p-5" style={{ borderColor: colors.line }}>
      <h2 className="mb-4 text-lg font-semibold">売上を入力して登録</h2>
      <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[10.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end" onSubmit={handleSubmit}>
        <label className="[&>*+*]:mt-1 text-sm font-medium"><span>日付</span><input type="date" required value={date} onChange={(event) => onDateChange(event.target.value)} className={inputClass} style={inputStyle} /></label>
        <label className="[&>*+*]:mt-1 text-sm font-medium"><span>区分</span><select value={category} onChange={(event) => onCategoryChange(event.target.value as SalesCategory)} className={inputClass} style={inputStyle}>{salesCategories.map((key) => <option key={key} value={key}>{salesCategoryLabels[key]}</option>)}</select></label>
        <label className="[&>*+*]:mt-1 text-sm font-medium"><span>売上（円）</span><input inputMode="numeric" required placeholder="円" value={salesYen} onChange={(event) => onSalesYenChange(event.target.value)} className={inputClass} style={inputStyle} /></label>
        <label className="[&>*+*]:mt-1 text-sm font-medium"><span>来場者数（人・任意）</span><input inputMode="numeric" placeholder="人" value={visitorCount} onChange={(event) => onVisitorCountChange(event.target.value)} className={inputClass} style={inputStyle} /></label>
        <button type="submit" disabled={submitting} className="h-10 rounded-md px-4 text-sm font-semibold text-white disabled:opacity-50" style={{ backgroundColor: colors.primary }}>{submitting ? "登録中…" : "登録する"}</button>
      </form>
    </section>
    <section className="rounded-lg border bg-white p-5" style={{ borderColor: colors.line }}>
      <h2 className="mb-2 text-lg font-semibold">CSVファイルでまとめて登録</h2>
      {registrationGuidanceReleased ? <CsvImportGuide description="1行目は見出しで、次の順に書きます。同じ日付・区分の売上は上書きされます。" columns={salesCsvColumns} header={salesCsvHeader} sampleCsvUrl={sampleCsvUrl} sampleFileName="sales-sample.csv" sampleLabel="見本のCSVをダウンロード" submitting={submitting} onFileChange={onFileChange} /> : <>
        <p className="mb-2 text-sm">1行目は見出しで、次の順に書きます。同じ日付・区分の売上は上書きされます。</p>
        <div className="mb-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr><th className="whitespace-nowrap pb-1 pr-3 font-semibold">見出し</th><th className="whitespace-nowrap pb-1 pr-3 font-semibold">意味</th><th className="pb-1 font-semibold">書き方</th></tr>
          </thead>
          <tbody>
            <tr><td className="whitespace-nowrap pr-3 font-mono">date</td><td className="whitespace-nowrap pr-3">日付</td><td>YYYY-MM-DD</td></tr>
            <tr><td className="whitespace-nowrap pr-3 font-mono">facility</td><td className="whitespace-nowrap pr-3">施設の ID</td><td>施設の登録で付いた ID</td></tr>
            <tr><td className="whitespace-nowrap pr-3 font-mono">category</td><td className="whitespace-nowrap pr-3">区分</td><td>lift_ticket・restaurant・shop・parking（またはリフト券・レストラン・ショップ・駐車場）</td></tr>
            <tr><td className="whitespace-nowrap pr-3 font-mono">sales_yen</td><td className="whitespace-nowrap pr-3">売上</td><td>円の整数</td></tr>
            <tr><td className="whitespace-nowrap pr-3 font-mono">visitors</td><td className="whitespace-nowrap pr-3">来場者数</td><td>整数。空欄可</td></tr>
          </tbody>
        </table>
        </div>
        <p className="mb-4 font-mono text-xs">{salesCsvHeader}</p>
        <div className="flex flex-wrap items-center gap-3"><label className="inline-flex h-10 cursor-pointer items-center rounded-md px-4 text-sm font-semibold text-white" style={{ backgroundColor: colors.primary, opacity: submitting ? 0.5 : 1 }}>CSVファイルを選んで登録<input type="file" accept=".csv,text/csv" className="hidden" disabled={submitting} onChange={handleFileChange} /></label><a href={sampleCsvUrl} download="sales-sample.csv" className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-semibold" style={{ borderColor: colors.primary, color: colors.primary }}>サンプルCSVをダウンロード</a></div>
      </>}
    </section>
    {message && <div role={message.kind === "error" ? "alert" : "status"} className="rounded-md border p-4 text-sm" style={message.kind === "success" ? { backgroundColor: colors.surface, borderColor: colors.primary } : { backgroundColor: "#FDF3DE", borderColor: colors.accent }}><p className="font-semibold">{message.kind === "success" ? "登録しました" : "登録できませんでした"}</p><ul className="mt-1 list-disc pl-5">{message.lines.map((line) => <li key={line}>{line}</li>)}</ul></div>}
    <section className="rounded-lg border bg-white p-5" style={{ borderColor: colors.line }}><h2 className="mb-4 text-lg font-semibold">登録済みの売上</h2>{loadError && <p className="mb-3 text-sm">{loadError}</p>}{records.length === 0 && !loadError ? <p className="text-sm">まだ登録された売上はありません。</p> : <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm"><thead style={{ backgroundColor: colors.surface }}><tr><th className="border-b px-3 py-2 text-left" style={{ borderColor: colors.line }}>日付</th><th className="border-b px-3 py-2 text-left" style={{ borderColor: colors.line }}>区分</th><th className="border-b px-3 py-2 text-right" style={{ borderColor: colors.line }}>売上（円）</th><th className="border-b px-3 py-2 text-right" style={{ borderColor: colors.line }}>来場者数（人）</th></tr></thead><tbody>{records.map((record) => <tr key={`${record.date}-${record.category}`}><td className="border-b px-3 py-2" style={{ borderColor: colors.line }}>{record.date}</td><td className="border-b px-3 py-2" style={{ borderColor: colors.line }}>{salesCategoryLabels[record.category] ?? record.category}</td><td className="border-b px-3 py-2 text-right tabular-nums" style={{ borderColor: colors.line }}>{numberFormatter.format(record.salesYen)}</td><td className="border-b px-3 py-2 text-right tabular-nums" style={{ borderColor: colors.line }}>{record.visitorCount === null ? "—" : numberFormatter.format(record.visitorCount)}</td></tr>)}</tbody></table></div>}</section>
  </div>;
}
