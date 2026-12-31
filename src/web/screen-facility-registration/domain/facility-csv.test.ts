import { describe, expect, it } from "vitest";
import { createCsvSampleUrl } from "../../../shared/csv-sample-url";
import { facilityCsvHeader, parseFacilityCsv } from "./facility-csv";

const offeredSample = () => decodeURIComponent(createCsvSampleUrl(facilityCsvHeader).replace("data:text/csv;charset=utf-8,", ""));

describe("facility CSV", () => {
  it("accepts the offered sample file as it is, with no rows", () => {
    expect(parseFacilityCsv(offeredSample())).toEqual({ kind: "parsed", rows: [] });
  });

  it("accepts rows written into the offered sample with the documented values", () => {
    expect(parseFacilityCsv(`${offeredSample()}白馬エリア,ski_resort,hakuba\n`)).toEqual({
      kind: "parsed",
      rows: [{ kind: "valid", name: "白馬エリア", facilityType: "ski_resort", jmaAreaCode: "hakuba" }],
    });
  });
});
