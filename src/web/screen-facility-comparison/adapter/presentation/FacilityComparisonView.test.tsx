import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { facilityComparisonAggregate } from "../repository/facility-comparison-aggregation";
import { FacilityComparisonView } from "./FacilityComparisonView";

describe("FacilityComparisonView", () => {
  it("renders the empty state without placeholder facilities or a unit without a value", () => {
    const html = renderToStaticMarkup(<FacilityComparisonView comparison={facilityComparisonAggregate("", 30, [])} />);

    expect(html).toContain("施設が登録されていません");
    expect(html).toContain("前売り比率 平均");
    expect(html).toContain("—");
    for (const placeholderFacilityId of ["facility-a", "facility-b", "facility-c", "facility-d"]) {
      expect(html).not.toContain(placeholderFacilityId);
    }
  });
});
