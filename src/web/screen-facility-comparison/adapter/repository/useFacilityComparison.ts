import { useMemo } from "react";
import type { FacilityComparison } from "../../domain/facility-comparison";
import { facilityComparisonAggregate } from "./facility-comparison-aggregation";
import { useSalesRecordList } from "../../../screen-sales-registration/adapter/repository/useSalesRecordList";
import type { WebFacility } from "../../../domain/facility";

export function useFacilityComparison(facilityId: string, periodDays: number, facilities?: readonly WebFacility[]): FacilityComparison | null {
  const { records, isLoading, loadError } = useSalesRecordList(facilityId);
  return useMemo(
    () => (isLoading || loadError !== null ? null : facilityComparisonAggregate(facilityId, periodDays, records, facilities)),
    [facilityId, periodDays, records, facilities, isLoading, loadError],
  );
}
