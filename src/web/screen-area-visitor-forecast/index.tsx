import { useEffect, useMemo } from "react";
import type { AreaVisitorForecast } from "../../domain/area-visitor-forecast/area-visitor-forecast";
import { AccuracySection } from "./adapter/presentation/AccuracySection";
import { ForecastSection } from "./adapter/presentation/ForecastSection";
import { RevenueCheckSection } from "./adapter/presentation/RevenueCheckSection";
import { SavedForecastsSection } from "./adapter/presentation/SavedForecastsSection";
import { SourcesSection } from "./adapter/presentation/SourcesSection";
import { useAreaVisitorForecast } from "./adapter/repository/useAreaVisitorForecast";
import { buildAreaVisitorForecastExamples } from "./domain/area-visitor-forecast-examples";

type AreaVisitorForecastScreenProps = {
  facilityId: string;
  periodDays: number;
  data?: AreaVisitorForecast | null;
  onExampleQuestionsChange?: (questions: readonly string[]) => void;
};

const areaLabels: Record<string, string> = {
  hakuba_four_facilities: "白馬エリア 4施設合計",
  gunma_four_districts: "群馬県 4地区合計",
};

export default function AreaVisitorForecastScreen({
  facilityId,
  data: storyData,
  onExampleQuestionsChange,
}: AreaVisitorForecastScreenProps) {
  const loadedData = useAreaVisitorForecast(
    facilityId,
    storyData === undefined,
  );
  const data = storyData === undefined ? loadedData : storyData;
  const examples = useMemo(
    () => (data === null || data === undefined ? [] : buildAreaVisitorForecastExamples(data.forecast)),
    [data],
  );
  useEffect(() => {
    onExampleQuestionsChange?.(examples);
    return () => onExampleQuestionsChange?.([]);
  }, [examples, onExampleQuestionsChange]);
  if (data === null || data === undefined) {
    return (
      <div className="mx-auto max-w-7xl bg-[#F6F7F9] p-4 text-[#1B2A41]" />
    );
  }
  const areaLabel = areaLabels[data.area] ?? "";
  return (
    <div className="mx-auto grid min-w-0 max-w-7xl grid-cols-[minmax(0,1fr)] gap-4 bg-[#F6F7F9] p-4 text-[#1B2A41]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif text-xl font-bold">白馬エリアの来場者数予測</h2>
        <span className="text-sm font-semibold">{areaLabel}</span>
      </div>
      <ForecastSection data={data} />
      <AccuracySection data={data} />
      <RevenueCheckSection data={data} />
      <SavedForecastsSection data={data} />
      <SourcesSection data={data} />
    </div>
  );
}
