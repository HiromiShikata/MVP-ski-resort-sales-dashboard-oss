import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { jmaAreaCodeLabels } from "../../../domain/facility";
import { FacilityRegistrationView } from "./FacilityRegistrationView";

const emptyProps = {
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

describe("FacilityRegistrationView", () => {
  it("renders every registration field and all supported facility types", () => {
    const html = renderToStaticMarkup(<FacilityRegistrationView {...emptyProps} />);

    for (const label of ["施設名", "施設種別", "予報区"]) expect(html).toContain(label);
    for (const label of ["スキー場", "ゴルフ場", "温浴施設", "その他"]) expect(html).toContain(label);
    for (const areaCode of ["200000", "150000", "070000", "016000"]) expect(html).toContain(areaCode);
    expect(html).toContain("登録済みの施設");
  });

  it("shows an empty dash instead of invented facility values", () => {
    const html = renderToStaticMarkup(<FacilityRegistrationView {...emptyProps} />);

    expect(html).toContain("—");
    expect(html).not.toContain("facility-a");
    expect(html).not.toContain("サンプル");
  });

  it("renders every registered facility field", () => {
    const html = renderToStaticMarkup(
      <FacilityRegistrationView
        {...emptyProps}
        registrationGuidanceReleased={true}
        facilities={[{ id: "facility-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" }]}
      />,
    );

    expect(html).toContain("北の森");
    expect(html).toContain("スキー場");
    expect(html).toContain(jmaAreaCodeLabels["200000"]);
  });
});
