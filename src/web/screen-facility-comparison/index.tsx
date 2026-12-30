import { FacilityComparisonView } from "./adapter/presentation/FacilityComparisonView";
import { useFacilityComparison } from "./adapter/repository/useFacilityComparison";
import type { WebFacility } from "../domain/facility";

export default function FacilityComparisonScreen({ facilityId, periodDays, facilities = [], registrationAction = null }: { facilityId: string; periodDays: number; facilities?: WebFacility[]; registrationAction?: { label: string; onClick: () => void } | null }) {
  const comparison = useFacilityComparison(facilityId, periodDays, facilities);
  return comparison === null ? null : <FacilityComparisonView comparison={comparison} registrationAction={registrationAction} />;
}
