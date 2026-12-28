import { describe, expect, it } from "vitest";
import { parseAccountCsv } from "./account-csv";

describe("parseAccountCsv", () => {
  it.each([
    {
      name: "BOM and CRLF",
      text: "\uFEFFloginId,displayName,roleName,facilityNames\r\nalice, Alice,Owner,North;South\r\n",
      expected: {
        rows: [{ loginId: "alice", displayName: "Alice", roleName: "Owner", facilityNames: ["North", "South"] }],
        errors: [],
      },
    },
    {
      name: "empty facility names",
      text: "loginId,displayName,roleName,facilityNames\nuser-1,利用者,売上担当,",
      expected: {
        rows: [{ loginId: "user-1", displayName: "利用者", roleName: "売上担当", facilityNames: [] }],
        errors: [],
      },
    },
  ])("parses $name", ({ text, expected }) => {
    expect(parseAccountCsv(text)).toEqual(expected);
  });

  it.each([
    { line: 2, text: "loginId,displayName,roleName,facilityNames\n,表示名,Owner,North" },
    { line: 3, text: "loginId,displayName,roleName,facilityNames\na,表示名,Owner,North\nb,,Owner,North" },
    { line: 4, text: "loginId,displayName,roleName,facilityNames\na,表示名,Owner,North\nb,表示名,,North\nc,表示名,Owner,North\nd,,,North" },
  ])("rejects missing required fields on line $line", ({ text, line }) => {
    const result = parseAccountCsv(text);

    expect(result.rows).toEqual([]);
    expect(result.errors).toEqual([expect.stringContaining(`行${line}`)]);
  });
});
