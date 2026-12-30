import { describe, expect, it } from "vitest";
import { createCsvSampleUrl } from "../../../shared/csv-sample-url";
import { accountCsvHeader, parseAccountCsv } from "./account-csv";

const offeredSample = () => decodeURIComponent(createCsvSampleUrl(accountCsvHeader).replace("data:text/csv;charset=utf-8,", ""));

describe("account CSV sample file", () => {
  it("is accepted as it is, with no rows", () => {
    expect(parseAccountCsv(offeredSample())).toEqual({ rows: [], errors: [] });
  });

  it("accepts rows written into it with the documented values", () => {
    expect(parseAccountCsv(`${offeredSample()}user-1,確認用アカウント,Owner,\nuser-2,確認用アカウント,Owner,白馬エリア;長野エリア\n`)).toEqual({
      rows: [
        { loginId: "user-1", displayName: "確認用アカウント", roleName: "Owner", facilityNames: [] },
        { loginId: "user-2", displayName: "確認用アカウント", roleName: "Owner", facilityNames: ["白馬エリア", "長野エリア"] },
      ],
      errors: [],
    });
  });
});
