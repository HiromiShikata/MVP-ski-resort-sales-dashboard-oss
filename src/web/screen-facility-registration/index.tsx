import { FacilityRegistrationView } from "./adapter/presentation/FacilityRegistrationView";
import { useFacilityRegistration } from "./adapter/repository/useFacilityRegistration";
import type { WebFacility } from "../domain/facility";
import { facilityTypeLabels, jmaAreaCodeLabels } from "../domain/facility";
import { useEffect, useMemo } from "react";


function buildFacilityRegistrationExamples(values: readonly { label: string; value: string }[]): string[] {
  return values.length === 3 ? values.map(({ label, value }) => `「${label}」の「${value}」について教えて`) : [];
}

export default function FacilityRegistrationScreen({
  facilities,
  onRegistered,
  onExampleQuestionsChange,
}: {
  facilities: WebFacility[];
  onRegistered: (facility: WebFacility) => void;
  onExampleQuestionsChange?: (questions: readonly string[]) => void;
}) {
  const form = useFacilityRegistration(onRegistered);
  const examples = useMemo(() => facilities.length === 0 ? [] : buildFacilityRegistrationExamples([
    { label: "施設名", value: facilities[0].name },
    { label: "施設種別", value: facilityTypeLabels[facilities[0].facilityType] },
    { label: "予報区", value: jmaAreaCodeLabels[facilities[0].jmaAreaCode as keyof typeof jmaAreaCodeLabels] },
  ]), [facilities]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  return (
    <FacilityRegistrationView
      {...form}
      facilities={facilities}
      onNameChange={form.setName}
      onFacilityTypeChange={form.setFacilityType}
      onJmaAreaCodeChange={form.setJmaAreaCode}
      onCancel={form.reset}
      onSubmit={async () => {
        await form.submit();
      }}
      csvResults={form.csvResults}
      onCsvUpload={form.importCsv}
    />
  );
}
