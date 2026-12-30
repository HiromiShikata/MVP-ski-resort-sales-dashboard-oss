import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RoleManagementView } from "./RoleManagementView";

describe("RoleManagementView", () => {
  it("renders owner access separately from custom role management", () => {
    const html = renderToStaticMarkup(
      <RoleManagementView view={{ status: "empty" } as never} />,
    );
    expect(html).toContain("権限管理");
    expect(html).toContain("Owner");
    expect(html).toContain("ロールを追加");
    expect(html).toContain("全施設");
    expect(html).toContain("割り当て");
    expect(html).not.toContain("経営層");
    expect(html).not.toContain("管理者");
    expect(html).not.toContain("担当者");
    expect(html).not.toContain("閲覧者");
    expect(html).not.toContain("テナント");
  });

  it("lists released sales plan and visitor forecast read/write rows independently", () => {
    const html = renderToStaticMarkup(
      <RoleManagementView
        roles={[{ id: "role-1", name: "担当", kind: "custom", facilityScope: "assigned", permissions: [{ area: "season-pass-sales-plan", operation: "read" }] }]}
        releasedScreens={["season-pass-sales-plan", "area-visitor-forecast"]}
      />,
    );
    expect(html).toContain("シーズン券・前売り券の販売計画（閲覧）");
    expect(html).toContain("シーズン券・前売り券の販売計画（編集）");
    expect(html).toContain("来場者数予測（閲覧）");
    expect(html).toContain("来場者数予測（編集）");
    expect(html).toContain('aria-label="担当 シーズン券・前売り券の販売計画（閲覧）" checked');
    expect(html).toContain('aria-label="担当 シーズン券・前売り券の販売計画（編集）"');
  });

  it("omits unreleased screen rows from the matrix and add-role checkboxes", () => {
    const html = renderToStaticMarkup(
      <RoleManagementView roles={[]} releasedScreens={[]} />,
    );
    expect(html).not.toContain("シーズン券・前売り券の販売計画");
    expect(html).not.toContain("来場者数予測");
  });
});
