import { useEffect, useMemo, useState } from "react";
import type { SalesCategory } from "../../domain/sales-record/sales-record";
import { createSalesRegistrationPayload, createSalesRegistrationSampleCsvUrl, validateSalesRegistrationForm, type SalesRegistrationFormValues, type SalesRegistrationMessage } from "./domain/sales-registration";
import { SalesRegistrationView } from "./adapter/presentation/SalesRegistrationView";
import { useSalesRecordList } from "./adapter/repository/useSalesRecordList";
import { useSalesRecordSubmit } from "./adapter/repository/useSalesRecordSubmit";
import { japaneseBusinessDate } from "../../shared/business-date";


function buildSalesRegistrationExamples(values: readonly { label: string; value: string }[]): string[] {
  return values.length === 3 ? values.map(({ label, value }) => `「${label}」の「${value}」について教えて`) : [];
}

export default function SalesRegistrationScreen({ facilityId, onExampleQuestionsChange }: { facilityId: string; onExampleQuestionsChange?: (questions: readonly string[]) => void }) {
  const [date, setDate] = useState(() => japaneseBusinessDate(new Date()));
  const [category, setCategory] = useState<SalesCategory>("lift_ticket");
  const [salesYen, setSalesYen] = useState("");
  const [visitorCount, setVisitorCount] = useState("");
  const [validationMessage, setValidationMessage] = useState<SalesRegistrationMessage>(null);
  const { records, loadError, reload } = useSalesRecordList(facilityId);
  const { message: submitMessage, submitting, submit, clearMessage } = useSalesRecordSubmit();

  useEffect(() => {
    setValidationMessage(null);
    clearMessage();
  }, [clearMessage, facilityId]);

  const message = validationMessage ?? submitMessage;
  const sampleCsvUrl = useMemo(() => createSalesRegistrationSampleCsvUrl(), []);
  const examples = useMemo(() => records.length === 0 ? [] : buildSalesRegistrationExamples([
    { label: "日付", value: records[0].date },
    { label: "売上（円）", value: new Intl.NumberFormat("ja-JP").format(records[0].salesYen) },
    { label: "来場者数（人）", value: records[0].visitorCount === null ? "—" : new Intl.NumberFormat("ja-JP").format(records[0].visitorCount) },
  ]), [records]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);

  const submitSales = async (values: SalesRegistrationFormValues, contentType: string, body = createSalesRegistrationPayload(facilityId, values)) => {
    setValidationMessage(null);
    if (!facilityId) {
      setValidationMessage({ kind: "error", lines: ["施設を選択してください"] });
      return false;
    }
    const succeeded = await submit(body, contentType);
    if (succeeded) await reload();
    return succeeded;
  };

  const onSubmit = async (values: SalesRegistrationFormValues) => {
    const errors = validateSalesRegistrationForm(values);
    if (errors.length > 0) {
      setValidationMessage({ kind: "error", lines: errors });
      return;
    }
    const succeeded = await submitSales(values, "application/json");
    if (succeeded) {
      setSalesYen("");
      setVisitorCount("");
    }
  };

  const onFileChange = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setValidationMessage({ kind: "error", lines: ["CSVファイルは1MBまでにしてください"] });
      return;
    }
    await submitSales({ date, category, salesYen, visitorCount }, "text/csv; charset=utf-8", await file.text());
  };

  return <SalesRegistrationView date={date} category={category} salesYen={salesYen} visitorCount={visitorCount} records={records} message={message} submitting={submitting} loadError={loadError} sampleCsvUrl={sampleCsvUrl} onDateChange={setDate} onCategoryChange={setCategory} onSalesYenChange={setSalesYen} onVisitorCountChange={setVisitorCount} onSubmit={onSubmit} onFileChange={onFileChange} />;
}
