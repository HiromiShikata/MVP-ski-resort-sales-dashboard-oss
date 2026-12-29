import { hakubaObservationMonths } from "../../domain/weather/hakuba-observation-monthly";
import { hakubaAreaTourismVisitors } from "../../domain/tourism/hakuba-area-tourism-visitors";
import { HakubaSnowTourismView } from "./adapter/presentation/HakubaSnowTourismView";
import { summarizeSeasons } from "./domain/hakuba-snow-tourism";

export default function HakubaSnowTourismScreen() {
  return (
    <HakubaSnowTourismView
      seasons={summarizeSeasons(hakubaObservationMonths)}
      observationMonths={hakubaObservationMonths}
      tourismRecords={hakubaAreaTourismVisitors}
      checkedOn="2026-12-29"
    />
  );
}
