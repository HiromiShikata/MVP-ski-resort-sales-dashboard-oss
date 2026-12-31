import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import { SavedForecastsSection } from "./SavedForecastsSection";

const checkNote = "別の地域で、予測が実績とどれだけ近いかを確かめるためのものです。";

const createForecast = (
  savedForecasts: AreaVisitorForecast["savedForecasts"],
): AreaVisitorForecast =>
  ({
    area: "all",
    unit: "visitors_per_day",
    history: [],
    forecast: {
      season: "2026-27",
      createdAt: "2026-12-01T00:00:00Z",
      method: "test",
      months: [],
    },
    accuracy: [],
    backtestTotals: [],
    revenueCheck: { rows: [] },
    savedForecasts,
  }) as unknown as AreaVisitorForecast;

describe("SavedForecastsSection", () => {
  afterEach(cleanup);

  it.each([
    {
      name: "canonical area keys",
      hakubaArea: "hakuba_four_facilities",
      gunmaArea: "gunma_four_districts",
    },
    {
      name: "public-data area labels",
      hakubaArea: "白馬エリア 4施設合計",
      gunmaArea: "群馬県 4地区合計",
    },
  ])("separates Hakuba and Gunma saved forecasts under their area headings ($name)", ({ hakubaArea, gunmaArea }) => {
    const hakubaForecast = 1234;
    const hakubaActual = 1200;
    const gunmaForecast = 5678;
    const gunmaActual = 5600;
    render(
      <SavedForecastsSection
        data={
          createForecast([
            {
              key: "hakuba-four-facilities-2026-27",
              area: hakubaArea,
              period: "2026-27",
              unit: "visitors_per_day",
              forecast: hakubaForecast,
              savedAt: "2026-12-01T00:00:00Z",
              actual: hakubaActual,
            },
            {
              key: "gunma-four-districts-2026-27",
              area: gunmaArea,
              period: "2026-27",
              unit: "thousand_visitors_per_month",
              forecast: gunmaForecast,
              savedAt: "2026-12-01T00:00:00Z",
              actual: gunmaActual,
            },
          ])
        }
      />,
    );

    const hakubaHeading = screen.getByRole("heading", { name: "白馬エリア" });
    const gunmaHeading = screen.getByRole("heading", { name: "群馬県" });
    expect(hakubaHeading.compareDocumentPosition(gunmaHeading)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.getByText(hakubaForecast.toLocaleString("ja-JP"))).toBeInTheDocument();
    expect(screen.getByText(hakubaActual.toLocaleString("ja-JP"))).toBeInTheDocument();
    expect(screen.getByText(gunmaForecast.toLocaleString("ja-JP"))).toBeInTheDocument();
    expect(screen.getByText(gunmaActual.toLocaleString("ja-JP"))).toBeInTheDocument();
    expect(screen.getAllByText(checkNote)).toHaveLength(1);
  });

  it("does not render a heading for an area with no saved forecasts", () => {
    render(
      <SavedForecastsSection
        data={
          createForecast([
            {
              key: "hakuba-four-facilities-2026-27",
              area: "hakuba_four_facilities",
              period: "2026-27",
              unit: "visitors_per_day",
              forecast: 1234,
              savedAt: "2026-12-01T00:00:00Z",
              actual: null,
            },
          ])
        }
      />,
    );

    expect(screen.getByRole("heading", { name: "白馬エリア" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "群馬県" })).not.toBeInTheDocument();
    expect(screen.queryByText(checkNote)).not.toBeInTheDocument();
  });
});
