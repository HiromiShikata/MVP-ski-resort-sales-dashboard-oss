import { SalesForecastView } from "./adapter/presentation/SalesForecastView";
import { useSalesForecast } from "./adapter/repository/useSalesForecast";

export default function SalesForecastScreen({ facilityId, periodDays }: { facilityId: string; periodDays: number }) {
  const view = useSalesForecast(facilityId, periodDays);
  return <SalesForecastView view={view} />;
}
