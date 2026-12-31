import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TenantManagementView } from "./TenantManagementView";

describe("TenantManagementView", () => {
  it("renders tenant listing and add controls without invented tenants", () => {
    const html = renderToStaticMarkup(<TenantManagementView view={{ status: "empty" } as never} />);
    expect(html).toContain("テナント");
    expect(html).toContain("追加");
    expect(html).toContain("データがありません");
    expect(html).not.toContain("サンプル");
  });
});
