import { hakubaObservationMonths } from "../../domain/weather/hakuba-observation-monthly";
import { hakubaAreaTourismVisitors } from "../../domain/tourism/hakuba-area-tourism-visitors";
import { HakubaSnowTourismView } from "./adapter/presentation/HakubaSnowTourismView";
import { summarizeSeasons } from "./domain/hakuba-snow-tourism";
import { useEffect, useMemo } from "react";


function buildHakubaSnowTourismExamples(values: readonly { label: string; value: string }[]): string[] {
  return values.length === 3 ? values.map(({ label, value }) => `「${label}」の「${value}」について教えて`) : [];
}

export default function HakubaSnowTourismScreen({ onExampleQuestionsChange }: { onExampleQuestionsChange?: (questions: readonly string[]) => void }) {
  const seasons = useMemo(() => summarizeSeasons(hakubaObservationMonths), []);
  const examples = useMemo(() => buildHakubaSnowTourismExamples([
    { label: "平均気温", value: `${seasons[0]?.meanTemperatureCelsius.value ?? "—"}℃` },
    { label: "降雪量", value: `${seasons[0]?.totalSnowfallCentimeters.value ?? "—"}cm` },
    { label: "最大積雪深", value: `${seasons[0]?.maxSnowDepthCentimeters.value ?? "—"}cm` },
  ]), [seasons]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  return (
    <HakubaSnowTourismView
      seasons={seasons}
      observationMonths={hakubaObservationMonths}
      tourismRecords={hakubaAreaTourismVisitors}
      checkedOn="2026-12-29"
    />
  );
}
