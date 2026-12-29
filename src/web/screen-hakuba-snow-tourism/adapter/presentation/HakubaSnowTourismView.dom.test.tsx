import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hakubaAreaTourismVisitors } from "../../../../domain/tourism/hakuba-area-tourism-visitors";
import { hakubaObservationMonths } from "../../../../domain/weather/hakuba-observation-monthly";
import { summarizeSeasons } from "../../domain/hakuba-snow-tourism";
import { HakubaSnowTourismView } from "./HakubaSnowTourismView";

function renderView() {
  return render(
    <HakubaSnowTourismView
      seasons={summarizeSeasons(hakubaObservationMonths)}
      observationMonths={hakubaObservationMonths}
      tourismRecords={hakubaAreaTourismVisitors}
      checkedOn="2026-12-29"
    />,
  );
}

describe("HakubaSnowTourismView", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("shows the title, the observation station and the forecast note without any resort name", () => {
    renderView();
    expect(screen.getByRole("heading", { level: 1, name: "白馬エリアの雪・気温と利用者数" })).toBeTruthy();
    expect(screen.getByText(/観測の値は白馬観測所/)).toBeTruthy();
    expect(screen.getByText(/予報は長野県の予報区の値/)).toBeTruthy();
  });

  it("labels the units and the axes of every table", () => {
    renderView();
    expect(screen.getAllByText("平均気温（℃）").length).toBeGreaterThan(0);
    expect(screen.getAllByText("降雪の合計（cm）").length).toBeGreaterThan(0);
    expect(screen.getAllByText("最深積雪（cm）").length).toBeGreaterThan(0);
    expect(screen.getAllByText("白馬村（百人）").length).toBeGreaterThan(0);
  });

  it("explains the JMA quality marks it displays", () => {
    renderView();
    expect(screen.getAllByText(/準正常値/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/資料不足値/).length).toBeGreaterThan(0);
  });

  it("leaves the 大町市 2021 total empty and says why", () => {
    renderView();
    const table = screen.getAllByRole("table").find((candidate) => candidate.textContent?.includes("2021年"))!;
    const row = within(table).getByRole("rowheader", { name: "2021年" }).closest("tr");
    expect(row).toBeTruthy();
    const cells = within(row!).getAllByRole("cell");
    expect(cells[2]?.textContent).toBe("");
    expect(screen.getAllByText(/大町市の2021年は、県の資料ごとに観光地の範囲と合計が異なるため空欄/).length).toBeGreaterThan(0);
  });

  it("states the source names and the credit line", () => {
    renderView();
    expect(screen.getAllByText(/出典：気象庁ホームページ/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/出典：観光地利用者数（長野県）、長野県、クリエイティブ・コモンズ・ライセンス表示4.0国際/).length).toBeGreaterThan(0);
  });
});
