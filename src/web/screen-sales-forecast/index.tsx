import { useEffect, useMemo } from "react";
import { SalesForecastView } from "./adapter/presentation/SalesForecastView";
import { useSalesForecast } from "./adapter/repository/useSalesForecast";


function buildSalesForecastExamples(values: readonly { label: string; value: string }[]): string[] {
  return values.length === 3 ? values.map(({ label, value }) => `「${label}」の「${value}」について教えて`) : [];
}

export default function SalesForecastScreen({ facilityId, periodDays, onExampleQuestionsChange }: { facilityId: string; periodDays: number; onExampleQuestionsChange?: (questions: readonly string[]) => void }) {
  const view = useSalesForecast(facilityId, periodDays);
  const examples = useMemo(() => view.summary === null || view.summary === undefined ? [] : buildSalesForecastExamples([
    { label: "予測売上", value: `${Math.round(view.summary.totalYen / 10000)}万円` },
    { label: "予測下限", value: `${Math.round(view.summary.lowerYen / 10000)}万円` },
    { label: "予測上限", value: `${Math.round(view.summary.upperYen / 10000)}万円` },
  ]), [view]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  return <SalesForecastView view={view} />;
}
