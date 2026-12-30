import { useEffect, useMemo, useState } from "react";
import type { WebFacility } from "../domain/facility";
import { AdSiteAccessInputView } from "./adapter/presentation/AdSiteAccessInputView";
import { useAdSiteAccessInput } from "./adapter/repository/useAdSiteAccessInput";
import { buildAdSiteAccessInputExamples } from "./domain/ad-site-access-input-examples";

export default function AdSiteAccessInputScreen({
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
  const form = useAdSiteAccessInput(selectedFacilityId);
  const examples = useMemo(() => buildAdSiteAccessInputExamples(form.records[0]), [form.records]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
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
