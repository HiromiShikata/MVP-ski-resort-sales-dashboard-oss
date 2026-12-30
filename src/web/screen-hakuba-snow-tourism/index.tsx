import { hakubaObservationMonths } from "../../domain/weather/hakuba-observation-monthly";
import { hakubaAreaTourismVisitors } from "../../domain/tourism/hakuba-area-tourism-visitors";
import { HakubaSnowTourismView } from "./adapter/presentation/HakubaSnowTourismView";
import { summarizeSeasons } from "./domain/hakuba-snow-tourism";
import { useEffect, useMemo } from "react";
import { buildAiQuestionExamples } from "../ai-question/domain/ai-question-examples";

export default function HakubaSnowTourismScreen({ onExampleQuestionsChange }: { onExampleQuestionsChange?: (questions: readonly string[]) => void }) {
  const seasons = useMemo(() => summarizeSeasons(hakubaObservationMonths), []);
  const examples = useMemo(() => buildAiQuestionExamples("hakuba-snow-tourism", [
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
