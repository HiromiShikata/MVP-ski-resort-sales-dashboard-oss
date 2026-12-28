import { useEffect, useState } from "react";
import type { WebFacility } from "../domain/facility";
import { AdvanceTicketInputView } from "./adapter/presentation/AdvanceTicketInputView";
import { useAdvanceTicketInput } from "./adapter/repository/useAdvanceTicketInput";
export default function AdvanceTicketInputScreen({
  facilityId,
  facilities,
}: {
  facilityId: string;
  facilities: WebFacility[];
}) {
  const [selectedFacilityId, setSelectedFacilityId] = useState(facilityId);
  useEffect(() => setSelectedFacilityId(facilityId), [facilityId]);
  const form = useAdvanceTicketInput(selectedFacilityId);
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
