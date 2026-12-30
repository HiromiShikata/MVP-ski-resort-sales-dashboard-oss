import { cleanup, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AreaVisitorForecastScreen from "./index";
import type { AreaVisitorForecast } from "../../domain/area-visitor-forecast/area-visitor-forecast";
import publicForecast from "../../worker/public-data/area-visitor-forecast.json";

const forecast: AreaVisitorForecast = {
  area: "hakuba_four_facilities", unit: "thousand_visitors", history: [],
  forecast: { season: "2026-27", createdAt: "2026-12-28T00:00:00Z", method: "visitors_only", months: [{ month: 12, meanThousand: 100, lowThousand: 90, highThousand: 110, actualThousand: null }, { month: "total", meanThousand: 100, lowThousand: 90, highThousand: 110, actualThousand: null }] },
  accuracy: [{ method: "one_month_ahead_update", month: 12, meanAbsoluteErrorPercentRecent4: 1, meanErrorPercentRecent4: 0, meanAbsoluteErrorPercentAll: 2, seasonCountAll: 3 }],
  backtestTotals: [], revenueCheck: publicForecast.revenueCheck, savedForecasts: [{ key: "hakuba_december", area: "白馬エリア 4施設合計", period: "2026-12", unit: "thousand_visitors_per_month", forecast: 158.6, savedAt: "2026-12-28T17:06:00Z", actual: null }, { key: "gunma_new_year", area: "群馬県 4地区合計", period: "2026-12-26..2027-01-03", unit: "visitors_per_day", forecast: 22047, savedAt: "2026-12-26T20:05:49Z", actual: null }],
};

describe("AreaVisitorForecastScreen", () => {
  beforeEach(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  it("leaves actual cells empty when the API returns null", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(Response.json(forecast)));
    vi.stubGlobal("fetch", fetchMock);
    render(<AreaVisitorForecastScreen facilityId="" periodDays={7} />);
    await screen.findAllByRole("cell");
    expect(screen.getAllByRole("cell").some((cell) => cell.textContent === "")).toBe(true);
    expect(screen.queryByText("one_month_ahead_update")).not.toBeInTheDocument();
    expect(screen.queryByText(/株式会社/)).not.toBeInTheDocument();
  }, 15000);
  it("does not show the forecast title while forecast data is unavailable", () => {
    render(<AreaVisitorForecastScreen facilityId="facility-a" periodDays={7} data={null} />);

    expect(screen.queryByText("白馬エリアの来場者数予測", { exact: true })).not.toBeInTheDocument();
  });
  it("uses Japanese saved-row labels and keeps raw chart keys out of rendered text", () => {
    render(<AreaVisitorForecastScreen facilityId="facility-a" periodDays={7} data={forecast} />);

    expect(screen.getAllByText("白馬エリア 4施設合計")).toHaveLength(2);
    expect(screen.getByText("群馬県 4地区合計")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("hakuba_december");
    expect(document.body).not.toHaveTextContent("gunma_new_year");
    expect(document.body).not.toHaveTextContent("low");
    expect(document.body).not.toHaveTextContent("band");
    expect(document.body).not.toHaveTextContent("mean");
  });

  it("shows the revenue growth check with the three-year mean differences and labels the visitor-based values as actuals", () => {
    render(<AreaVisitorForecastScreen facilityId="facility-a" periodDays={7} data={forecast} />);

    const section = screen.getByRole("heading", { name: "売上確認" }).closest("section");
    expect(section).not.toBeNull();
    expect(section).toHaveTextContent("2024年7月期〜2026年7月期 3年");
    expect(section).toHaveTextContent("来場者数の実績から");
    expect(section).toHaveTextContent("15.6");
    expect(section).toHaveTextContent("7.2");
    expect(section).toHaveTextContent("12.7");
    expect(section).toHaveTextContent("39.1%");
    expect(section).toHaveTextContent("—");
  });

  it("states the unit and keeps the season total out of the monthly chart", () => {
    render(<AreaVisitorForecastScreen facilityId="facility-a" periodDays={7} data={forecast} />);

    expect(screen.getByLabelText("月別来場者数予測チャート")).toBeInTheDocument();
    expect(screen.getByText("月別の来場者数（単位: 千人）。12月から3月の4か月を表示")).toBeInTheDocument();
    expect(screen.getByText("来場者数（単位: 千人）。実績は観測後に入ります")).toBeInTheDocument();
  });

  it("reports examples whose quoted values are visible and clears them on unmount", async () => {
    const onExampleQuestionsChange = vi.fn();
    const examplesForecast: AreaVisitorForecast = {
      ...forecast,
      forecast: {
        ...forecast.forecast,
        months: [
          { month: 12, meanThousand: 100, lowThousand: 90, highThousand: 110, actualThousand: null },
          { month: 1, meanThousand: 80, lowThousand: 70, highThousand: 90, actualThousand: null },
          { month: "total", meanThousand: 120, lowThousand: 110, highThousand: 130, actualThousand: null },
        ],
      },
    };
    const view = render(<AreaVisitorForecastScreen facilityId="facility-a" periodDays={7} data={examplesForecast} onExampleQuestionsChange={onExampleQuestionsChange} />);
    await waitFor(() => expect(onExampleQuestionsChange.mock.calls.at(-1)?.[0]).toHaveLength(3));
    const questions = onExampleQuestionsChange.mock.calls.at(-1)?.[0] as readonly string[];
    expect(questions).toEqual([
      "「予測 2026-27」の12月の「予測」の「100」について教えて",
      "「予測 2026-27」の合計の「予測」の「120」について教えて",
      "「予測 2026-27」の1月の「予測」の「80」について教えて",
    ]);
    for (const question of questions) {
      const values = [...question.matchAll(/「([^」]+)」/g)].map((match) => match[1]);
      expect(values.length).toBeGreaterThan(0);
      for (const value of values) expect(document.body.textContent).toContain(value);
    }
    view.unmount();
    expect(onExampleQuestionsChange.mock.calls.at(-1)?.[0]).toEqual([]);
  });
});
