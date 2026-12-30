import { useEffect, useMemo, useState } from "react";
import type { WebFacility } from "../domain/facility";
import { AdvanceTicketInputView } from "./adapter/presentation/AdvanceTicketInputView";
import { useAdvanceTicketInput } from "./adapter/repository/useAdvanceTicketInput";

function buildAdvanceTicketInputExamples(values: readonly { label: string; value: string }[]): string[] {
  return values.length === 3 ? values.map(({ label, value }) => `「${label}」の「${value}」について教えて`) : [];
}

export default function AdvanceTicketInputScreen({
  facilityId,
  facilities,
  onExampleQuestionsChange,
}: {
  facilityId: string;
  facilities: WebFacility[];
  onExampleQuestionsChange?: (questions: readonly string[]) => void;
}) {
  const [selectedFacilityId, setSelectedFacilityId] = useState(facilityId);
  useEffect(() => setSelectedFacilityId(facilityId), [facilityId]);
  const form = useAdvanceTicketInput(selectedFacilityId);
  const examples = useMemo(() => form.records.length === 0 ? [] : buildAdvanceTicketInputExamples([
    { label: "購入日", value: form.records[0].purchaseDate },
    { label: "利用日", value: form.records[0].usageDate },
    { label: "枚数", value: String(form.records[0].ticketCount) },
  ]), [form.records]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  return (
    <AdvanceTicketInputView
      {...form}
      facilityId={selectedFacilityId}
      facilities={facilities}
      onFacilityChange={setSelectedFacilityId}
      onPurchaseDateChange={form.setPurchaseDate}
      onUsageDateChange={form.setUsageDate}
      onTicketTypeChange={form.setTicketType}
      onTicketCountChange={form.setTicketCount}
      onAmountYenChange={form.setAmountYen}
      onCancel={form.reset}
      onSubmit={form.submit}
    />
  );
}
