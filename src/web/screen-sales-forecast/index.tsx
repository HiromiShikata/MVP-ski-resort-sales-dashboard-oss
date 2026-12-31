import { useEffect, useMemo } from "react";
import { SalesForecastView } from "./adapter/presentation/SalesForecastView";
import { useSalesForecast } from "./adapter/repository/useSalesForecast";
import { buildSalesForecastExamples } from "./domain/sales-forecast-examples";

export default function SalesForecastScreen({ facilityId, periodDays, onExampleQuestionsChange }: { facilityId: string; periodDays: number; onExampleQuestionsChange?: (questions: readonly string[]) => void }) {
  const view = useSalesForecast(facilityId, periodDays);
  const examples = useMemo(() => "summary" in view && view.summary !== null ? buildSalesForecastExamples(view) : [], [view]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  return <SalesForecastView view={view} />;
}
