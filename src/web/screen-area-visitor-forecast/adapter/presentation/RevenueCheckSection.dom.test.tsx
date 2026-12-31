import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import publicForecast from "../../../../worker/public-data/area-visitor-forecast.json";
import { RevenueCheckSection } from "./RevenueCheckSection";

describe("RevenueCheckSection", () => {
  afterEach(cleanup);

  it("names each fiscal year whose preseason forecast missed by more than the same-growth method, with both errors", () => {
    render(<RevenueCheckSection data={publicForecast as unknown as AreaVisitorForecast} />);

    expect(
      screen.getByText(
        "事前の予測が「前年と同じ伸び」より外れたのは、2024年7月期（事前の予測との差 16.0 ポイント、前年と同じ伸びとの差 14.8 ポイント）と2025年7月期（事前の予測との差 23.9 ポイント、前年と同じ伸びとの差 4.0 ポイント）の 2 年です",
      ),
    ).toBeInTheDocument();
  });
});
