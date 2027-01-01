/** @vitest-environment jsdom */

import { renderToStaticMarkup } from "react-dom/server";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";
import { AdSiteAccessInputView } from "./AdSiteAccessInputView";

const emptyProps = {
  facilityId: "",
  recordDate: "",
  channel: "google" as const,
  adCostYen: "",
  impressionCount: "",
  clickCount: "",
  siteSessionCount: "",
  advancePurchaseCount: "",
  facilities: [],
  records: [],
  submitting: false,
  error: null,
  onFacilityChange: () => undefined,
  onRecordDateChange: () => undefined,
  onChannelChange: () => undefined,
  onAdCostYenChange: () => undefined,
  onImpressionCountChange: () => undefined,
  onClickCountChange: () => undefined,
  onSiteSessionCountChange: () => undefined,
  onAdvancePurchaseCountChange: () => undefined,
  onSubmit: async () => undefined,
};

describe("AdSiteAccessInputView", () => {
  it("renders every ad and site-access field", () => {
    const html = renderToStaticMarkup(<AdSiteAccessInputView {...emptyProps} />);

    for (const label of ["施設", "日付", "広告費", "表示回数", "クリック数", "サイトのアクセス数"]) expect(html).toContain(label);
    for (const label of ["Google 広告", "Yahoo!広告", "Meta", "LINE", "チラシ", "広告以外"]) expect(html).toContain(label);
    expect(html).toContain("登録済みの広告・サイトアクセス");
    expect(html).toContain("—");
  });

  it("offers an optional advance purchase count for a paid channel only", () => {
    const { unmount } = render(<AdSiteAccessInputView {...emptyProps} channel="google" />);

    expect(screen.getByLabelText("前売り購入（件）")).not.toBeRequired();
    unmount();
  });

  it("hides the advance purchase count for an organic record", () => {
    const { unmount } = render(<AdSiteAccessInputView {...emptyProps} channel="organic" />);

    expect(screen.queryByLabelText("前売り購入（件）")).not.toBeInTheDocument();
    unmount();
  });

  it("hides paid metrics for an organic record", () => {
    render(<AdSiteAccessInputView {...emptyProps} channel="organic" />);

    expect(screen.getByRole("combobox", { name: "経路" })).toHaveValue("organic");
    expect(screen.getByLabelText("サイトのアクセス数")).toBeInTheDocument();
    expect(screen.queryByLabelText("広告費（円）")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("表示回数")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("クリック数")).not.toBeInTheDocument();
  });

  it("renders all registered record fields", () => {
    const html = renderToStaticMarkup(
      <AdSiteAccessInputView
        {...emptyProps}
        facilities={[{ id: "facility-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" }]}
        records={[{ id: "ad-1", facilityId: "facility-1", recordDate: "2026-12-01", channel: "google", adCostYen: 10000, impressionCount: 2000, clickCount: 120, siteSessionCount: 90, createdAtIso: "2026-12-01T01:00:00.000Z", updatedAtIso: "2026-12-01T01:00:00.000Z" }]}
      />,
    );

    for (const value of ["北の森", "2026-12-01", "10,000", "2,000", "120", "90"]) expect(html).toContain(value);
  });

  it("shows the channel and registered purchase count in each facility cell", () => {
    render(
      <AdSiteAccessInputView
        {...emptyProps}
        channel="organic"
        facilities={[{ id: "facility-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" }]}
        records={[
          { id: "ad-1", facilityId: "facility-1", recordDate: "2026-12-01", channel: "google", adCostYen: 10000, impressionCount: 2000, clickCount: 120, siteSessionCount: 90, advancePurchaseCount: 0, createdAtIso: "2026-12-01T01:00:00.000Z", updatedAtIso: "2026-12-01T01:00:00.000Z" },
          { id: "organic-1", facilityId: "facility-1", recordDate: "2026-12-02", channel: "organic", adCostYen: null, impressionCount: null, clickCount: null, siteSessionCount: 50, advancePurchaseCount: null, createdAtIso: "2026-12-02T01:00:00.000Z", updatedAtIso: "2026-12-02T01:00:00.000Z" },
        ]}
      />,
    );

    const tables = screen.getAllByRole("table");
    const table = tables[tables.length - 1];
    expect(within(table).getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "施設",
      "日付",
      "広告費",
      "表示回数",
      "クリック数",
      "サイトのアクセス数",
      "登録日",
    ]);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(within(rows[0]).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "北の森Google 広告前売り購入 0件",
      "2026-12-01",
      "10,000",
      "2,000",
      "120",
      "90",
      "2026-12-01",
    ]);
    expect(within(rows[1]).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "北の森広告以外",
      "2026-12-02",
      "—",
      "—",
      "—",
      "50",
      "2026-12-02",
    ]);
    expect(within(rows[0]).getAllByRole("cell")[0].querySelector("br")).not.toBeNull();
    expect(within(rows[1]).getAllByRole("cell")[0].querySelector("br")).not.toBeNull();
    expect(within(rows[0]).getAllByRole("cell")[0]).toHaveTextContent("前売り購入 0件");
    expect(within(rows[1]).getAllByRole("cell")[0]).not.toHaveTextContent("前売り購入");
  });

  it("names a Yahoo record in the registration list and shows a dash when the channel is missing", () => {
    render(
      <AdSiteAccessInputView
        {...emptyProps}
        facilities={[{ id: "facility-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" }]}
        records={[
          { id: "ad-2", facilityId: "facility-1", recordDate: "2026-12-03", channel: "yahoo", adCostYen: 5000, impressionCount: 1000, clickCount: 60, siteSessionCount: 40, advancePurchaseCount: null, createdAtIso: "2026-12-03T01:00:00.000Z", updatedAtIso: "2026-12-03T01:00:00.000Z" },
          { id: "ad-3", facilityId: "facility-1", recordDate: "2026-12-04", channel: null as unknown as "google", adCostYen: null, impressionCount: null, clickCount: null, siteSessionCount: 30, advancePurchaseCount: null, createdAtIso: "2026-12-04T01:00:00.000Z", updatedAtIso: "2026-12-04T01:00:00.000Z" },
        ]}
      />,
    );

    const tables = screen.getAllByRole("table");
    const table = tables[tables.length - 1];
    const rows = within(table).getAllByRole("row").slice(1);
    expect(within(rows[0]).getAllByRole("cell")[0].textContent).toBe("北の森Yahoo!広告");
    expect(within(rows[1]).getAllByRole("cell")[0].textContent).toBe("北の森—");
  });
});
