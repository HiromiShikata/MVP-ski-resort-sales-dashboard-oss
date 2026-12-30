import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { jmaAreaCodeLabels, jmaAreaCodeOptions } from "../../../domain/facility";
import { FacilityRegistrationView } from "./FacilityRegistrationView";

const props = {
  name: "",
  facilityType: "ski_resort" as const,
  jmaAreaCode: "",
  submitting: false,
  error: null,
  onNameChange: () => undefined,
  onFacilityTypeChange: () => undefined,
  onJmaAreaCodeChange: () => undefined,
  onSubmit: async () => undefined,
};

describe("FacilityRegistrationView registered list and CSV explanation", () => {
  it.each(jmaAreaCodeOptions)("lists forecast area %s by its select label and the Japanese date", (code) => {
    const html = renderToStaticMarkup(
      <FacilityRegistrationView
        {...props}
        facilities={[{ id: "facility-1", name: "白馬エリア", facilityType: "ski_resort", jmaAreaCode: code, createdAtIso: "2026-12-30T15:00:00Z" }]}
      />,
    );
    expect(html).toContain(`<td>${jmaAreaCodeLabels[code]}</td>`);
    expect(html).toContain("<td>2026-12-31</td>");
  });

  it("explains every column, its values and offers the sample file", () => {
    const html = renderToStaticMarkup(<FacilityRegistrationView {...props} facilities={[]} />);
    for (const heading of ["見出し", "意味", "書き方"]) expect(html).toContain(heading);
    for (const column of ["name", "type", "regionCode"]) expect(html).toContain(`>${column}</td>`);
    for (const value of ["ski_resort（スキー場）", "golf_course（ゴルフ場）", "hot_spring（温浴施設）", "other（その他）"]) expect(html).toContain(value);
    for (const code of jmaAreaCodeOptions) expect(html).toContain(`${code}：${jmaAreaCodeLabels[code]}`);
    expect(html).toContain('download="facility-sample.csv"');
    expect(html).toContain(`data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFFname,type,regionCode\n")}`);
  });
});
