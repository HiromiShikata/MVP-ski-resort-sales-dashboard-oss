import { useEffect, useState } from "react";
import type { WebFacility } from "../domain/facility";
import { AdSiteAccessInputView } from "./adapter/presentation/AdSiteAccessInputView";
import { useAdSiteAccessInput } from "./adapter/repository/useAdSiteAccessInput";

export default function AdSiteAccessInputScreen({
  facilityId,
  facilities,
}: {
  facilityId: string;
  facilities: WebFacility[];
}) {
  const [selectedFacilityId, setSelectedFacilityId] = useState(facilityId);
  useEffect(() => setSelectedFacilityId(facilityId), [facilityId]);
  const form = useAdSiteAccessInput(selectedFacilityId);
  return (
    <AdSiteAccessInputView
      {...form}
      facilityId={selectedFacilityId}
      facilities={facilities}
      onFacilityChange={setSelectedFacilityId}
      onRecordDateChange={form.setRecordDate}
      onAdCostYenChange={form.setAdCostYen}
      onImpressionCountChange={form.setImpressionCount}
      onClickCountChange={form.setClickCount}
      onSiteSessionCountChange={form.setSiteSessionCount}
      onCancel={form.reset}
      onSubmit={form.submit}
    />
  );
}
