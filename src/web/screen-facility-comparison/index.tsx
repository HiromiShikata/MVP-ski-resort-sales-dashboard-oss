import { FacilityComparisonView } from "./adapter/presentation/FacilityComparisonView";
import { useFacilityComparisonState } from "./adapter/repository/useFacilityComparison";
import { facilityComparisonAggregate } from "./adapter/repository/facility-comparison-aggregation";
import { buildFacilityComparisonExamples } from "./domain/facility-comparison-examples";
import type { WebFacility } from "../domain/facility";
import { canReadScreen } from "../home/domain/screen-access";
import type { Role } from "../../domain/auth/permission";
import { useEffect, useMemo } from "react";

export default function FacilityComparisonScreen({ facilityId, periodDays, facilities = [], facilitiesLoaded = false, onOpen, onExampleQuestionsChange, role, registrationGuidanceReleased = false }: { facilityId: string; periodDays: number; facilities?: WebFacility[]; facilitiesLoaded?: boolean; onOpen?: (screen: import("../home/domain/screens").ScreenKey) => void; onExampleQuestionsChange?: (questions: readonly string[]) => void; role?: Role; registrationGuidanceReleased?: boolean }) {
  const comparisonState = useFacilityComparisonState(facilityId, facilities);
  const comparison = useMemo(() => facilityId === "" ? facilityComparisonAggregate("", periodDays, [], facilities) : comparisonState.isLoading || comparisonState.loadedFacilityId !== facilityId ? null : facilityComparisonAggregate(facilityId, periodDays, comparisonState.records, facilities, comparisonState.advanceTickets, comparisonState.advanceTicketUnavailableFacilityIds), [comparisonState.isLoading, comparisonState.loadedFacilityId, comparisonState.records, comparisonState.advanceTickets, comparisonState.advanceTicketUnavailableFacilityIds, facilityId, periodDays, facilities]);
  const selectedFacilityRow = comparison?.rows.find((row) => row.facilityId === facilityId);
  const examples = useMemo(() => {
    if (!registrationGuidanceReleased || comparison === null || comparisonState.isLoading || comparisonState.loadError !== null || comparisonState.loadedFacilityId !== facilityId || selectedFacilityRow?.salesManYen === null) return [];
    return buildFacilityComparisonExamples(comparison);
  }, [comparison, comparisonState.isLoading, comparisonState.loadError, comparisonState.loadedFacilityId, facilityId, registrationGuidanceReleased, selectedFacilityRow?.salesManYen]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  const emptyFacilities = facilitiesLoaded && facilities.length === 0;
  const displayedComparison = comparison ?? (emptyFacilities ? facilityComparisonAggregate("", periodDays, [], []) : null);
  if (displayedComparison === null) return null;
  const noSales = displayedComparison.rows.find((row) => row.facilityId === facilityId)?.salesManYen === null;
  const actionTarget = emptyFacilities ? "facility-registration" : "sales-registration";
  const action = canReadScreen({ role, releasedScreens: undefined, key: actionTarget })
    ? { label: emptyFacilities ? "施設の登録" : "売上の登録", onClick: () => onOpen?.(emptyFacilities ? "facility-registration" : "sales-registration") }
    : null;
  return <FacilityComparisonView comparison={displayedComparison} guidance={registrationGuidanceReleased && facilitiesLoaded && comparisonState.loadError === null && (emptyFacilities || (facilityId !== "" && noSales)) ? { message: emptyFacilities ? "施設と売上を登録すると、施設ごとの売上と来場者数を表示できます。" : "売上を登録すると、施設ごとの売上と来場者数を表示できます。", action } : null} />;
}
