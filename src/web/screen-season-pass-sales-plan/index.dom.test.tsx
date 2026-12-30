import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SeasonPassSalesPlanScreen from "./index";
import publicMarket from "../../worker/public-data/market-ticket-price.json";
import publicForecast from "../../worker/public-data/area-visitor-forecast.json";

const emptyMarket = {
  season: "2026-27", checkedAt: "2026-12-28T00:00:00Z",
  products: { season_pass: { listCount: 0, datedListCount: 0, undatedListCount: 0, sellerCount: 0, months: [], firstSaleMonth: [], priceLevelCount: [], withLimitCount: 0, withPerksCount: 0 }, advance_ticket: { listCount: 0, datedListCount: 0, undatedListCount: 0, sellerCount: 0, months: [], firstSaleMonth: [], priceLevelCount: [], withLimitCount: 0, withPerksCount: 0 } },
};

const areaEmpty = { history: [] };

function assertVisibleQuotedValues(question: string): void {
  const values = [...question.matchAll(/「([^」]+)」/g)].map((match) => match[1]);
  expect(values.length).toBeGreaterThan(0);
  for (const value of values) expect(document.body.textContent).toContain(value);
}

describe("SeasonPassSalesPlanScreen", () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  beforeEach(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));
  it("shows an empty state without made-up numeric values or daysMedian", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => Promise.resolve(Response.json(String(input).includes("area-visitor-forecast") ? areaEmpty : String(input).includes("market-ticket-price") ? emptyMarket : { records: [] })));
    vi.stubGlobal("fetch", fetchMock);
    render(<SeasonPassSalesPlanScreen facilityId="facility-a" periodDays={7} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByText(/daysMedian/i)).not.toBeInTheDocument();
    expect(screen.queryByText("999999")).not.toBeInTheDocument();
    expect(screen.queryByText("架空の販売者")).not.toBeInTheDocument();
    expect(screen.queryByText(/株式会社/)).not.toBeInTheDocument();
  });

  it("shows only the empty message in the sales record section when there are no records", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => Promise.resolve(Response.json(String(input).includes("area-visitor-forecast") ? areaEmpty : String(input).includes("market-ticket-price") ? emptyMarket : { records: [] })));
    vi.stubGlobal("fetch", fetchMock);
    render(<SeasonPassSalesPlanScreen facilityId="facility-a" periodDays={7} />);

    await waitFor(() => expect(screen.getByRole("heading", { name: "販売記録" })).toBeInTheDocument());

    const salesRecordSection = screen.getByRole("heading", { name: "販売記録" }).parentElement;
    expect(salesRecordSection).toHaveTextContent("販売記録はまだありません。下のフォームかCSVで登録すると、ここに表示されます");
    expect(salesRecordSection?.querySelector("table")).not.toBeInTheDocument();
  });

  it("clears tier dates when changing the ticket type", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => Promise.resolve(Response.json(String(input).includes("area-visitor-forecast") ? areaEmpty : String(input).includes("market-ticket-price") ? emptyMarket : { records: [
      { id: "season-a", facilityId: "facility-a", ticketType: "season_pass", season: "2026-27", tierName: "A", saleDate: "2026-10-01", priceYen: 100, perks: "", ticketCount: 2, quantityLimit: 10, createdAt: "2026-10-01T00:00:00Z" },
      { id: "season-b", facilityId: "facility-a", ticketType: "season_pass", season: "2026-27", tierName: "B", saleDate: "2026-10-03", priceYen: 90, perks: "", ticketCount: 2, quantityLimit: 10, createdAt: "2026-10-01T00:00:00Z" },
      { id: "advance-a", facilityId: "facility-a", ticketType: "advance_ticket", season: "2026-27", tierName: "A", saleDate: "2026-11-01", priceYen: 80, perks: "", ticketCount: 2, quantityLimit: 10, createdAt: "2026-10-01T00:00:00Z" },
      { id: "advance-b", facilityId: "facility-a", ticketType: "advance_ticket", season: "2026-27", tierName: "B", saleDate: "2026-11-03", priceYen: 70, perks: "", ticketCount: 2, quantityLimit: 10, createdAt: "2026-10-01T00:00:00Z" },
    ] })));
    vi.stubGlobal("fetch", fetchMock);
    render(<SeasonPassSalesPlanScreen facilityId="facility-a" periodDays={7} />);
    await waitFor(() => expect(screen.getAllByLabelText("券の種類")[0]).toBeInTheDocument());
    const tierInputs = screen.getAllByDisplayValue("2026-10-03");
    fireEvent.change(tierInputs[0], { target: { value: "2026-10-20" } });
    fireEvent.change(screen.getByLabelText("券の種類"), { target: { value: "advance_ticket" } });
    await waitFor(() => expect(screen.getAllByRole("textbox").some((input) => (input as HTMLInputElement).value === "2026-11-03" || (input as HTMLInputElement).value === "")).toBe(true));
    expect(screen.getAllByRole("textbox").map((input) => (input as HTMLInputElement).value)).not.toContain("2026-10-20");
  });

  it("renders the recorded, day, and tier calculation columns from entered records", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => Promise.resolve(Response.json(String(input).includes("area-visitor-forecast") ? areaEmpty : String(input).includes("market-ticket-price") ? emptyMarket : { records: [{ id: "record-1", facilityId: "facility-a", ticketType: "season_pass", season: "2025-26", tierName: "早割", saleDate: "2025-10-01", priceYen: 10000, perks: "", ticketCount: 2, quantityLimit: 10, createdAt: "2025-10-01T00:00:00Z" }] })));
    vi.stubGlobal("fetch", fetchMock);
    render(<SeasonPassSalesPlanScreen facilityId="facility-a" periodDays={7} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.getByText("記録のまま")).toBeInTheDocument();
    expect(screen.getByText(/計算 1/)).toBeInTheDocument();
    expect(screen.getByText(/計算 2/)).toBeInTheDocument();
    expect(screen.queryByText(/株式会社/)).not.toBeInTheDocument();
  });

  it.each(["season_pass", "advance_ticket"] as const)("reports visible examples for %s", async (ticketType) => {
    const onExampleQuestionsChange = vi.fn();
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("area-visitor-forecast")) return Promise.resolve(Response.json(publicForecast));
      if (url.includes("market-ticket-price")) return Promise.resolve(Response.json(publicMarket));
      return Promise.resolve(Response.json({ records: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const view = render(<SeasonPassSalesPlanScreen facilityId="facility-a" periodDays={7} onExampleQuestionsChange={onExampleQuestionsChange} />);
    await waitFor(() => expect(onExampleQuestionsChange.mock.calls.at(-1)?.[0]).toHaveLength(3));
    if (ticketType === "advance_ticket") {
      fireEvent.change(screen.getByLabelText("券の種類"), { target: { value: ticketType } });
      await waitFor(() => expect(onExampleQuestionsChange.mock.calls.at(-1)?.[0]).toHaveLength(3));
    }
    const questions = onExampleQuestionsChange.mock.calls.at(-1)?.[0] as readonly string[];
    for (const question of questions) assertVisibleQuotedValues(question);
    view.unmount();
    expect(onExampleQuestionsChange.mock.calls.at(-1)?.[0]).toEqual([]);
  });
});
