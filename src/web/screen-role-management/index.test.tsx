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
          { id: "tenant-1", name: "Tenant Alpha" },
          { id: "tenant-2", name: "Tenant Beta" },
        ]}
      />,
    );

    expect(html).toContain('<select aria-label="テナント"');
    expect(html).toContain('<option value="tenant-1">Tenant Alpha</option>');
    expect(html).toContain(
      '<option value="tenant-2" selected="">Tenant Beta</option>',
    );
    expect(html).toContain("権限管理");
  });
});
