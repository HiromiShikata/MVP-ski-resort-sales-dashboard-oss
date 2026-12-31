import { describe, expect, it } from "vitest";
import { parseSalesCsv } from "./parse-sales-csv";

const header = "date,facility,category,sales_yen,visitors";

describe("parseSalesCsv", () => {
  it.each([
    {
      name: "basic rows",
      input: `${header}\n2026-12-01,facility-a,lift_ticket,120000,300\n2026-12-01,facility-a,parking,8000,`,
      rows: [
        { lineNumber: 2, date: "2026-12-01", facilityId: "facility-a", category: "lift_ticket", salesYen: 120000, visitorCount: 300 },
        { lineNumber: 3, date: "2026-12-01", facilityId: "facility-a", category: "parking", salesYen: 8000, visitorCount: null },
      ],
    },
    {
      name: "BOM, CRLF, blank lines, uppercase header",
      input: `\uFEFFDATE,Facility,CATEGORY,Sales_Yen,Visitors\r\n\r\n2026-12-02,facility-b,shop,5000,12\r\n`,
      rows: [{ lineNumber: 3, date: "2026-12-02", facilityId: "facility-b", category: "shop", salesYen: 5000, visitorCount: 12 }],
    },
    {
      name: "Japanese category labels, slash dates, quoted amounts with commas",
      input: `${header}\n2026/12/03,facility-c,レストラン,"1,234,000",45\n2026-12-03,facility-d,駐車場,0,0`,
      rows: [
        { lineNumber: 2, date: "2026-12-03", facilityId: "facility-c", category: "restaurant", salesYen: 1234000, visitorCount: 45 },
        { lineNumber: 3, date: "2026-12-03", facilityId: "facility-d", category: "parking", salesYen: 0, visitorCount: 0 },
      ],
    },
    {
      name: "non-numeric values are passed through for validation",
      input: `${header}\n2026-12-04,facility-a,lift_ticket,abc,-1`,
      rows: [{ lineNumber: 2, date: "2026-12-04", facilityId: "facility-a", category: "lift_ticket", salesYen: "abc", visitorCount: "-1" }],
    },
  ])("parses $name", ({ input, rows }) => {
    expect(parseSalesCsv(input)).toEqual({ kind: "parsed", rows });
  });

  it.each([
    { name: "empty file", input: "", errors: ["CSVファイルが空です"] },
    { name: "whitespace only", input: " \n\n", errors: ["CSVファイルが空です"] },
    { name: "wrong header", input: "date,facility,category,sales\n2026-12-01,a,shop,1", errors: [`1行目の見出しは「${header}」にしてください`] },
    { name: "header only", input: `${header}\n`, errors: ["CSVファイルにデータ行がありません"] },
    {
      name: "wrong column count",
      input: `${header}\n2026-12-01,facility-a,shop,100\n2026-12-01,facility-a,shop,100,1,extra`,
      errors: ["2行目: 列の数が5ではありません（4列）", "3行目: 列の数が5ではありません（6列）"],
    },
  ])("rejects $name", ({ input, errors }) => {
    expect(parseSalesCsv(input)).toEqual({ kind: "invalid", errors });
  });
});
