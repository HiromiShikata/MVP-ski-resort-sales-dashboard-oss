import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SalesRegistrationView, type SalesRegistrationViewProps } from "./SalesRegistrationView";

const props: SalesRegistrationViewProps = {
  date: "2026-12-27",
  category: "lift_ticket",
  salesYen: "",
  visitorCount: "",
  records: [],
  message: null,
  submitting: false,
  loadError: null,
  sampleCsvUrl: "/sample.csv",
  onDateChange: () => undefined,
  onCategoryChange: () => undefined,
  onSalesYenChange: () => undefined,
  onVisitorCountChange: () => undefined,
  onSubmit: async () => undefined,
  onFileChange: async () => undefined,
};

describe("SalesRegistrationView input placeholders", () => {
  it("shows only the unit of each numeric input, never an example figure", () => {
    const html = renderToStaticMarkup(<SalesRegistrationView {...props} />);
    const placeholders = [...html.matchAll(/placeholder="([^"]*)"/g)].map((match) => match[1]);
    expect(placeholders).toContain("円");
    expect(placeholders).toContain("人");
    expect(placeholders.filter((text) => /\d|例/.test(text))).toEqual([]);
  });
});
