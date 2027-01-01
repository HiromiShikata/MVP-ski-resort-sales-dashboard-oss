import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RoleManagementPage } from "./index";

describe("RoleManagementPage", () => {
  it.each([
    { name: "empty tenant list", tenants: [] },
    { name: "missing tenant list", tenants: undefined },
  ])("does not render a tenant selector for $name", ({ tenants }) => {
    const html = renderToStaticMarkup(
      <RoleManagementPage tenantId={null} tenants={tenants} />,
    );

    expect(html).not.toContain('aria-label="テナント"');
    expect(html).toContain("権限管理");
  });

  it("renders the tenant selector and preserves the selected tenant", () => {
    const html = renderToStaticMarkup(
      <RoleManagementPage
        tenantId="tenant-2"
        tenants={[
          { id: "tenant-1", name: "雪山スキー場" },
          { id: "tenant-2", name: "高原スキー場" },
        ]}
      />,
    );

    expect(html).toContain('<select aria-label="テナント"');
    expect(html).toContain('<option value="tenant-1">雪山スキー場</option>');
    expect(html).toContain(
      '<option value="tenant-2" selected="">高原スキー場</option>',
    );
    expect(html).toContain("権限管理");
  });
});
