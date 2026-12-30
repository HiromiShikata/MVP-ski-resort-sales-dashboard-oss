import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { facilityComparisonAggregate } from "../repository/facility-comparison-aggregation";
import { FacilityComparisonView } from "./FacilityComparisonView";

describe("FacilityComparisonView", () => {
  it("renders the empty state without placeholder facilities or a unit without a value", () => {
    const html = renderToStaticMarkup(<FacilityComparisonView comparison={facilityComparisonAggregate("", 30, [])} />);

    expect(html).toContain("施設が登録されていません");
    expect(html).toContain("施設の比較");
    expect(html).toContain("施設を登録すると、施設別の売上や前年比を比較できます。");
    expect(html).toContain("前売り比率 平均");
    expect(html).toContain("—");
    for (const placeholderFacilityId of ["facility-a", "facility-b", "facility-c", "facility-d"]) {
      expect(html).not.toContain(placeholderFacilityId);
    }
  });

  it("shows a registration button only when the user can open the registration screen", () => {
    const comparison = facilityComparisonAggregate("", 30, []);
    const withPermission = renderToStaticMarkup(
      <FacilityComparisonView
        comparison={comparison}
        registrationAction={{ label: "施設の登録", onClick: () => undefined }}
      />,
    );
    const withoutPermission = renderToStaticMarkup(
      <FacilityComparisonView comparison={comparison} registrationAction={null} />,
    );

    expect(withPermission).toContain("施設の登録");
    expect(withoutPermission).not.toContain("施設の登録");
  });

  it("does not show registration guidance when comparison data exists", () => {
    const html = renderToStaticMarkup(
      <FacilityComparisonView
        comparison={facilityComparisonAggregate("facility-a", 30, [
          { date: "2026-12-18", facilityId: "facility-a", category: "lift_ticket", salesYen: 120000, visitorCount: 100 },
        ])}
        registrationAction={{ label: "施設の登録", onClick: () => undefined }}
      />,
    );

    expect(html).not.toContain("施設を登録すると、施設別の売上や前年比を比較できます。");
  });
});
