import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccountIssuanceView } from "./AccountIssuanceView";

describe("AccountIssuanceView issued list and CSV explanation", () => {
  it("shows the issue date in Japanese time", () => {
    const html = renderToStaticMarkup(
      <AccountIssuanceView
        accounts={[{ loginId: "user-1", displayName: "確認用アカウント", roleId: "role-1", roleName: "Owner", facilityIds: [], createdAt: "2026-12-30T15:00:00Z" }]}
      />,
    );
    expect(html).toContain("<td>2026-12-31</td>");
  });

  it("explains every column with the registered values and offers the sample file", () => {
    const html = renderToStaticMarkup(
      <AccountIssuanceView
        roles={[{ id: "role-1", name: "Owner" }, { id: "role-2", name: "担当" }]}
        facilities={[{ id: "facility-1", name: "白馬エリア" }]}
      />,
    );
    for (const heading of ["見出し", "意味", "書き方"]) expect(html).toContain(heading);
    for (const column of ["loginId", "displayName", "roleName", "facilityNames"]) expect(html).toContain(`>${column}</td>`);
    expect(html).toContain("英数字・_・- の3〜32文字");
    expect(html).toContain("1〜50文字");
    expect(html).toContain("登録されているロール名（Owner・担当）");
    expect(html).toContain("登録されている施設名（白馬エリア）。複数は ; で区切る。空欄可");
    expect(html).toContain('download="account-sample.csv"');
    expect(html).toContain(`data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFFloginId,displayName,roleName,facilityNames\n")}`);
  });
});
