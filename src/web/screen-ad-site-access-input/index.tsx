import { useEffect, useMemo, useState } from "react";
import type { WebFacility } from "../domain/facility";
import { AdSiteAccessInputView } from "./adapter/presentation/AdSiteAccessInputView";
import { useAdSiteAccessInput } from "./adapter/repository/useAdSiteAccessInput";
import { buildAdSiteAccessInputExamples } from "./domain/ad-site-access-input-examples";

export default function AdSiteAccessInputScreen({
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
  const form = useAdSiteAccessInput(selectedFacilityId);
  const { records } = form;
  const newestRecord = useMemo(() => records.reduce<typeof records[number] | undefined>((newest, record) => newest === undefined || record.recordDate > newest.recordDate ? record : newest, undefined), [records]);
  const examples = useMemo(() => buildAdSiteAccessInputExamples(newestRecord), [newestRecord]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  return (
    <AdSiteAccessInputView
      {...form}
      facilityId={selectedFacilityId}
      facilities={facilities}
      onFacilityChange={setSelectedFacilityId}
      onRecordDateChange={form.setRecordDate}
      onChannelChange={form.setChannel}
      onAdCostYenChange={form.setAdCostYen}
      onImpressionCountChange={form.setImpressionCount}
      onClickCountChange={form.setClickCount}
      onSiteSessionCountChange={form.setSiteSessionCount}
      advancePurchaseCount={form.advancePurchaseCount}
      onAdvancePurchaseCountChange={form.setAdvancePurchaseCount}
      onCancel={form.reset}
      onSubmit={form.submit}
      registrationGuidanceReleased={registrationGuidanceReleased}
    />
  );
}
