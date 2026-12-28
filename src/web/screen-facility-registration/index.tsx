import { FacilityRegistrationView } from "./adapter/presentation/FacilityRegistrationView";
import { useFacilityRegistration } from "./adapter/repository/useFacilityRegistration";
import type { WebFacility } from "../domain/facility";

export default function FacilityRegistrationScreen({
  facilities,
  onRegistered,
}: {
  facilities: WebFacility[];
  onRegistered: (facility: WebFacility) => void;
}) {
  const form = useFacilityRegistration(onRegistered);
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
