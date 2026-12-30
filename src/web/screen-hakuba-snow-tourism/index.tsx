import { hakubaObservationMonths } from "../../domain/weather/hakuba-observation-monthly";
import { hakubaAreaTourismVisitors } from "../../domain/tourism/hakuba-area-tourism-visitors";
import { HakubaSnowTourismView } from "./adapter/presentation/HakubaSnowTourismView";
import { summarizeSeasons } from "./domain/hakuba-snow-tourism";
import { buildHakubaSnowTourismExamples } from "./domain/hakuba-snow-tourism-examples";
import { useEffect, useMemo } from "react";
export default function HakubaSnowTourismScreen({ onExampleQuestionsChange }: { onExampleQuestionsChange?: (questions: readonly string[]) => void }) {
  const seasons = useMemo(() => summarizeSeasons(hakubaObservationMonths), []);
  const examples = useMemo(() => buildHakubaSnowTourismExamples(seasons[0]), [seasons]);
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
