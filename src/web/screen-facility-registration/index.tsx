import { FacilityRegistrationView } from "./adapter/presentation/FacilityRegistrationView";
import { useFacilityRegistration } from "./adapter/repository/useFacilityRegistration";
import type { WebFacility } from "../domain/facility";
import { facilityTypeLabels, jmaAreaCodeLabels } from "../domain/facility";
import { useEffect, useMemo } from "react";
import { buildFacilityRegistrationExamples } from "./domain/facility-registration-examples";

export default function FacilityRegistrationScreen({
  facilities,
  onRegistered,
  onExampleQuestionsChange,
  registrationGuidanceReleased = false,
}: {
  facilities: WebFacility[];
  onRegistered: (facility: WebFacility) => void;
  onExampleQuestionsChange?: (questions: readonly string[]) => void;
  registrationGuidanceReleased?: boolean;
}) {
  const form = useFacilityRegistration(onRegistered);
  const examples = useMemo(() => buildFacilityRegistrationExamples(facilities[0], facilities[0] ? facilityTypeLabels[facilities[0].facilityType] : undefined, facilities[0] ? jmaAreaCodeLabels[facilities[0].jmaAreaCode as keyof typeof jmaAreaCodeLabels] : undefined), [facilities]);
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
      registrationGuidanceReleased={registrationGuidanceReleased}
    />
  );
}
