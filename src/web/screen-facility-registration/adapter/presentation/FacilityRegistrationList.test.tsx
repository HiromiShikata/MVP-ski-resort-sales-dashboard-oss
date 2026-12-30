import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { jmaAreaCodeLabels, jmaAreaCodeOptions } from "../../../domain/facility";
import { FacilityRegistrationView } from "./FacilityRegistrationView";

const props = {
  name: "",
  facilityType: "ski_resort" as const,
  jmaAreaCode: "",
  facilities: [],
  submitting: false,
  error: null,
  onNameChange: () => undefined,
  onFacilityTypeChange: () => undefined,
  onJmaAreaCodeChange: () => undefined,
  onSubmit: async () => undefined,
};

describe("FacilityRegistrationView registered list and CSV explanation", () => {
  it.each([
    { registrationGuidanceReleased: false, expectedArea: "200000", expectedDate: "2026-12-30" },
    { registrationGuidanceReleased: true, expectedArea: jmaAreaCodeLabels["200000"], expectedDate: "2026-12-31" },
  ])("renders the forecast area and registered date for the switch=$registrationGuidanceReleased state", ({ registrationGuidanceReleased, expectedArea, expectedDate }) => {
    const html = renderToStaticMarkup(
      <FacilityRegistrationView
        {...props}
        registrationGuidanceReleased={registrationGuidanceReleased}
        facilities={[{ id: "facility-1", name: "白馬エリア", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-30T15:00:00Z" }]}
      />,
    );
    expect(html).toContain(`<td>${expectedArea}</td>`);
    expect(html).toContain(`<td>${expectedDate}</td>`);
  });

  it.each([
    { registrationGuidanceReleased: false, guideHeadings: false, sampleDownload: false },
    { registrationGuidanceReleased: true, guideHeadings: true, sampleDownload: true },
  ])("renders the facility CSV card in the switch=$registrationGuidanceReleased state", ({ registrationGuidanceReleased, guideHeadings, sampleDownload }) => {
    const html = renderToStaticMarkup(<FacilityRegistrationView {...props} facilities={[]} registrationGuidanceReleased={registrationGuidanceReleased} />);
    expect(html).toContain("name,type,regionCode");
    expect(html.includes("見出し</th>")).toBe(guideHeadings);
    expect(html.includes('download="facility-sample.csv"')).toBe(sampleDownload);
    expect(html.includes(`data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFFname,type,regionCode\n")}`)).toBe(sampleDownload);
    if (guideHeadings) {
      for (const value of ["ski_resort（スキー場）", "golf_course（ゴルフ場）", "hot_spring（温浴施設）", "other（その他）"]) expect(html).toContain(value);
      for (const code of jmaAreaCodeOptions) expect(html).toContain(`${code}：${jmaAreaCodeLabels[code]}`);
    }
  });
});
