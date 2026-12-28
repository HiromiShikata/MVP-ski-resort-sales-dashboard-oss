import { FacilityComparisonView } from "./adapter/presentation/FacilityComparisonView";
import { useFacilityComparison } from "./adapter/repository/useFacilityComparison";
import type { WebFacility } from "../domain/facility";

export default function FacilityComparisonScreen({ facilityId, periodDays, facilities = [] }: { facilityId: string; periodDays: number; facilities?: WebFacility[] }) {
  const comparison = useFacilityComparison(facilityId, periodDays, facilities);
  return comparison === null ? null : <FacilityComparisonView comparison={comparison} />;
}
