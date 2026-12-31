import { facilityTypeOptions, type WebFacilityType } from "../../domain/facility";

export const facilityCsvHeader = "name,type,regionCode";

export type FacilityCsvRow =
  | { kind: "valid"; name: string; facilityType: WebFacilityType; jmaAreaCode: string }
  | { kind: "invalid"; name: string };

export type FacilityCsv = { kind: "invalid_header" } | { kind: "parsed"; rows: FacilityCsvRow[] };

export function parseFacilityCsv(text: string): FacilityCsv {
  const lines = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter(Boolean);
  const header = lines.shift()?.split(",").map((value) => value.trim()) ?? [];
  if (header[0] !== "name" || header[1] !== "type") return { kind: "invalid_header" };
  return {
    kind: "parsed",
    rows: lines.map((line) => {
      const [name = "", type = "", jmaAreaCode = ""] = line.split(",").map((value) => value.trim());
      const facilityType = facilityTypeOptions.find((option) => option.id === type)?.id;
      return !name || facilityType === undefined || !jmaAreaCode
        ? { kind: "invalid", name }
        : { kind: "valid", name, facilityType, jmaAreaCode };
    }),
  };
}
