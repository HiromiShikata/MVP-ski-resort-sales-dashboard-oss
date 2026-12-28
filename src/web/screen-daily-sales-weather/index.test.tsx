import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import DailySalesWeatherScreen from "./index";

vi.mock("./adapter/repository/useDailySalesWeather", () => ({
  useDailySalesWeather: () => null,
}));
vi.mock("../screen-sales-registration/adapter/repository/useSalesRecordList", () => ({
  useSalesRecordList: () => ({ records: [] }),
}));
vi.mock("./adapter/presentation/DailySalesWeatherView", () => ({
  DailySalesWeatherView: ({ facilityName }: { facilityName: string }) => <h1>{facilityName}</h1>,
}));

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
});
