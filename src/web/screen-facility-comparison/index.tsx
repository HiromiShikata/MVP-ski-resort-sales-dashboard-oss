import { FacilityComparisonView } from "./adapter/presentation/FacilityComparisonView";
import { useFacilityComparison } from "./adapter/repository/useFacilityComparison";
import { facilityComparisonAggregate } from "./adapter/repository/facility-comparison-aggregation";
import type { WebFacility } from "../domain/facility";
import { canReadScreen } from "../home/domain/screen-access";
import type { Role } from "../../domain/auth/permission";
import { useEffect, useMemo } from "react";

export default function FacilityComparisonScreen({ facilityId, periodDays, facilities = [], facilitiesLoaded = false, onOpen, onExampleQuestionsChange, role }: { facilityId: string; periodDays: number; facilities?: WebFacility[]; facilitiesLoaded?: boolean; onOpen?: (screen: import("../home/domain/screens").ScreenKey) => void; onExampleQuestionsChange?: (questions: readonly string[]) => void; role?: Role }) {
  const comparison = useFacilityComparison(facilityId, periodDays, facilities);
  const format = new Intl.NumberFormat("ja-JP");
  const examples = useMemo(() => {
    if (!comparison || comparison.summary.salesManYen === null) return [];
    return [
      `「直近${periodDays}日 売上 合計」の「${format.format(comparison.summary.salesManYen)} 万円」について教えて`,
      comparison.summary.visitorCount === null ? `「施設別 比較」の「${comparison.rows[0]?.facilityName ?? ""}」について教えて` : `「来場者数 合計」の「${format.format(comparison.summary.visitorCount)} 人」について教えて`,
      comparison.rows[0]?.salesManYen === null || comparison.rows[0] === undefined ? `「施設別 比較」の「${comparison.rows[0]?.facilityName ?? ""}」について教えて` : `「施設別 比較」の「${comparison.rows[0].facilityName}」の「${format.format(comparison.rows[0].salesManYen)} 万円」について教えて`,
    ];
  }, [comparison, periodDays]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  const emptyFacilities = facilitiesLoaded && facilities.length === 0;
  const displayedComparison = comparison ?? (emptyFacilities ? facilityComparisonAggregate("", periodDays, [], []) : null);
  if (displayedComparison === null) return null;
  const noSales = displayedComparison.summary.salesManYen === null;
  const actionTarget = emptyFacilities ? "facility-registration" : "sales-registration";
  const action = canReadScreen({ role, releasedScreens: undefined, key: actionTarget })
    ? { label: emptyFacilities ? "施設の登録" : "売上の登録", onClick: () => onOpen?.(emptyFacilities ? "facility-registration" : "sales-registration") }
    : null;
  return <FacilityComparisonView comparison={displayedComparison} guidance={facilitiesLoaded && (emptyFacilities || noSales) ? { message: emptyFacilities ? "施設と売上を登録すると、施設ごとの売上と来場者数を表示できます。" : "売上を登録すると、施設ごとの売上と来場者数を表示できます。", action } : null} />;
}
