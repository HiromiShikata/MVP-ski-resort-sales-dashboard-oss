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
});
