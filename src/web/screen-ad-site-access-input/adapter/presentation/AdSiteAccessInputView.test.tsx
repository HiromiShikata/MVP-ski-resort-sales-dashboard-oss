import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdSiteAccessInputView } from "./AdSiteAccessInputView";

const emptyProps = {
  facilityId: "",
  recordDate: "",
  adCostYen: "",
  impressionCount: "",
  clickCount: "",
  siteSessionCount: "",
  facilities: [],
  records: [],
  submitting: false,
  error: null,
  onFacilityChange: () => undefined,
  onRecordDateChange: () => undefined,
  onAdCostYenChange: () => undefined,
  onImpressionCountChange: () => undefined,
  onClickCountChange: () => undefined,
  onSiteSessionCountChange: () => undefined,
  onSubmit: async () => undefined,
};

describe("AdSiteAccessInputView", () => {
  it("renders every ad and site-access field", () => {
    const html = renderToStaticMarkup(<AdSiteAccessInputView {...emptyProps} />);

    for (const label of ["施設", "日付", "広告費", "表示回数", "クリック数", "サイトのアクセス数"]) expect(html).toContain(label);
    expect(html).toContain("登録済みの広告・サイトアクセス");
    expect(html).toContain("—");
  });

  it("renders all registered record fields", () => {
    const html = renderToStaticMarkup(
      <AdSiteAccessInputView
        {...emptyProps}
        facilities={[{ id: "facility-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" }]}
        records={[{ id: "ad-1", facilityId: "facility-1", recordDate: "2026-12-01", adCostYen: 10000, impressionCount: 2000, clickCount: 120, siteSessionCount: 90, createdAtIso: "2026-12-01T01:00:00.000Z", updatedAtIso: "2026-12-01T01:00:00.000Z" }]}
      />,
    );

    for (const value of ["北の森", "2026-12-01", "10,000", "2,000", "120", "90"]) expect(html).toContain(value);
  });
});
