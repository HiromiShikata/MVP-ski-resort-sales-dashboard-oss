/** @vitest-environment jsdom */

import { renderToStaticMarkup } from "react-dom/server";
import { render, screen } from "@testing-library/react";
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
});
