import { useEffect, useMemo, useState } from "react";
import type { WebFacility } from "../domain/facility";
import { AdvanceTicketInputView } from "./adapter/presentation/AdvanceTicketInputView";
import { useAdvanceTicketInput } from "./adapter/repository/useAdvanceTicketInput";
import { buildAdvanceTicketInputExamples } from "./domain/advance-ticket-input-examples";

export default function AdvanceTicketInputScreen({
  facilityId,
  facilities,
  onExampleQuestionsChange,
  registrationGuidanceReleased = false,
}: {
  facilityId: string;
  facilities: WebFacility[];
  onExampleQuestionsChange?: (questions: readonly string[]) => void;
  registrationGuidanceReleased?: boolean;
}) {
  const [selectedFacilityId, setSelectedFacilityId] = useState(facilityId);
  const [trackedFacilityId, setTrackedFacilityId] = useState(facilityId);
  if (trackedFacilityId !== facilityId) {
    setTrackedFacilityId(facilityId);
    setSelectedFacilityId(facilityId);
  }
  const form = useAdvanceTicketInput(selectedFacilityId);
  const { records } = form;
  const newestPurchaseRecord = useMemo(() => records.reduce<typeof records[number] | undefined>((newest, record) => newest === undefined || record.purchaseDate > newest.purchaseDate ? record : newest, undefined), [records]);
  const examples = useMemo(() => buildAdvanceTicketInputExamples(newestPurchaseRecord), [newestPurchaseRecord]);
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
      registrationGuidanceReleased={registrationGuidanceReleased}
    />
  );
}
