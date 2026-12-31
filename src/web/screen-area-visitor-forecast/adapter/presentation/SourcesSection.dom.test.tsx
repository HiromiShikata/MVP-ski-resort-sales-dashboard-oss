import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import publicForecast from "../../../../worker/public-data/area-visitor-forecast.json";
import { SourcesSection } from "./SourcesSection";

describe("SourcesSection", () => {
  afterEach(cleanup);

  it("lists each public source with its link and states that private source names are withheld", () => {
    render(<SourcesSection data={publicForecast as unknown as AreaVisitorForecast} />);

    expect(screen.getByRole("link", { name: "日本政府観光局（JNTO）" })).toHaveAttribute(
      "href",
      "https://www.jnto.go.jp/statistics/data/visitors-statistics/",
    );
    expect(screen.getByRole("link", { name: "群馬県（令和 6 年度）" })).toHaveAttribute(
      "href",
      "https://www.pref.gunma.jp/site/houdou/682425.html",
    );
    expect(screen.getAllByText(/資料の名前は出していません/)).toHaveLength(2);
    expect(screen.getByText("期間: 2016-17〜2025-26 シーズン")).toBeInTheDocument();
    expect(screen.queryByText(/未登録/)).not.toBeInTheDocument();
  });
});
