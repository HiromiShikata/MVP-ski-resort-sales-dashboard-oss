import { useEffect, useMemo, useState } from "react";
import type { WebFacility } from "../domain/facility";
import { AdSiteAccessInputView } from "./adapter/presentation/AdSiteAccessInputView";
import { useAdSiteAccessInput } from "./adapter/repository/useAdSiteAccessInput";
import { buildAiQuestionExamples } from "../ai-question/domain/ai-question-examples";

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
  const examples = useMemo(() => form.records.length === 0 ? [] : buildAiQuestionExamples("ad-site-access-input", [
    { label: "日付", value: form.records[0].recordDate },
    { label: "広告費（円）", value: new Intl.NumberFormat("ja-JP").format(form.records[0].adCostYen) },
    { label: "サイト訪問数", value: new Intl.NumberFormat("ja-JP").format(form.records[0].siteSessionCount) },
  ]), [form.records]);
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
