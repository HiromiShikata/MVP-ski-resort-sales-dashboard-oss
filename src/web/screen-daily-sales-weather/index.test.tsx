import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import DailySalesWeatherScreen from "./index";
import { DailySalesWeatherView } from "./adapter/presentation/DailySalesWeatherView";
import { buildDailyRows, summarizeSales } from "./domain/sales-weather-rows";

vi.mock("./adapter/repository/useDailySalesWeather", () => ({
  useDailySalesWeather: () => null,
}));
vi.mock("../screen-sales-registration/adapter/repository/useSalesRecordList", () => ({
  useSalesRecordList: () => ({ records: [] }),
}));
vi.mock("./adapter/presentation/DailySalesWeatherView", async () => {
  const actual = await vi.importActual<typeof import("./adapter/presentation/DailySalesWeatherView")>("./adapter/presentation/DailySalesWeatherView");
  return actual;
});

describe("DailySalesWeatherScreen", () => {
  it("uses the selected facility name and leaves unknown facilities unnamed", () => {
    const known = renderToStaticMarkup(
      <DailySalesWeatherScreen
        facilityId="facility-1"
        periodDays={7}
        facilities={[{ id: "facility-1", name: "North", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-26T00:00:00Z" }]}
      />,
    );
    const unknown = renderToStaticMarkup(
      <DailySalesWeatherScreen
        facilityId="missing"
        periodDays={7}
        facilities={[{ id: "facility-1", name: "North", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-26T00:00:00Z" }]}
      />,
    );

    expect(known).toContain("North");
    expect(unknown).not.toContain("missing");
  });

  it("shows weather observed at 白馬 while sales are not registered", () => {
    const rows = buildDailyRows({
      facilityId: "facility-1",
      periodDays: 1,
      endDate: "2026-12-26",
      registeredSales: [],
      weatherDays: [{ date: "2026-12-26", kind: "observed", weather: "雪", temperatureMaxCelsius: 2, temperatureMinCelsius: -4, snowDepthCentimeters: 80 }],
    });
    const html = renderToStaticMarkup(
      <DailySalesWeatherView
        facilityName="白馬エリア"
        periodDays={1}
        granularity="daily"
        onGranularityChange={() => undefined}
        weatherSourceLabel="天気：気象庁 白馬"
        dailyRows={rows}
        chartRows={rows}
        summary={summarizeSales(rows)}
        registrationAction={{ label: "売上の登録", onClick: () => undefined }}
      />,
    );

    expect(html).toContain("白馬エリア");
    expect(html).toContain("雪");
    expect(html).toContain("売上を登録すると、日別・週別の売上と天気を表示できます。");
    expect(html).toContain("売上の登録");
  });
});
