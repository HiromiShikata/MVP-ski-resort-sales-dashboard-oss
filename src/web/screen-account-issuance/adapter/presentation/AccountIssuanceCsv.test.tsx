import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccountIssuanceView } from "./AccountIssuanceView";

describe("AccountIssuanceView issued list and CSV explanation", () => {
  it.each([
    { registrationGuidanceReleased: false, expectedDate: "2026-12-30" },
    { registrationGuidanceReleased: true, expectedDate: "2026-12-31" },
  ])("shows the issue date in the switch=$registrationGuidanceReleased state", ({ registrationGuidanceReleased, expectedDate }) => {
    const html = renderToStaticMarkup(
      <AccountIssuanceView
        registrationGuidanceReleased={registrationGuidanceReleased}
        accounts={[{ loginId: "user-1", displayName: "確認用アカウント", roleId: "role-1", roleName: "Owner", facilityIds: [], createdAt: "2026-12-30T15:00:00Z" }]}
      />,
    );
    expect(html).toContain(`<td>${expectedDate}</td>`);
  });

  it.each([
    { registrationGuidanceReleased: false, guideHeadings: false, sampleDownload: false, csvCardLayout: "nested" },
    { registrationGuidanceReleased: true, guideHeadings: true, sampleDownload: true, csvCardLayout: "full-width" },
  ])("renders the account CSV card in the switch=$registrationGuidanceReleased state", ({ registrationGuidanceReleased, guideHeadings, sampleDownload, csvCardLayout }) => {
    const html = renderToStaticMarkup(
      <AccountIssuanceView
        registrationGuidanceReleased={registrationGuidanceReleased}
        roles={[{ id: "role-1", name: "Owner" }, { id: "role-2", name: "担当" }]}
        facilities={[{ id: "facility-1", name: "白馬エリア" }]}
      />,
    );
    if (guideHeadings) expect(html).toContain("loginId,displayName,roleName,facilityNames");
    expect(html.includes("見出し</th>")).toBe(guideHeadings);
    expect(html.includes('download="account-sample.csv"')).toBe(sampleDownload);
    expect(html.includes(`data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFFloginId,displayName,roleName,facilityNames\n")}`)).toBe(sampleDownload);
    const csvHeading = '<h3 class="mb-3 text-lg font-semibold">CSVで発行</h3>';
    const csvIndex = html.indexOf(csvHeading);
    const layoutMarker = csvCardLayout === "nested"
      ? '<div class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5"><div class="rounded-lg border bg-white p-5 shadow-xs">'
      : '<div class="min-w-0 rounded-lg border bg-white p-5 shadow-xs">';
    expect(html.lastIndexOf(layoutMarker, csvIndex)).toBeGreaterThanOrEqual(0);
    if (guideHeadings) {
      for (const column of ["loginId", "displayName", "roleName", "facilityNames"]) expect(html).toContain(`>${column}</td>`);
      expect(html).toContain("英数字・_・- の3〜32文字");
      expect(html).toContain("1〜50文字");
      expect(html).toContain("登録されているロール名（Owner・担当）");
      expect(html).toContain("登録されている施設名（白馬エリア）。複数は ; で区切る。空欄可");
    }
  });
});
