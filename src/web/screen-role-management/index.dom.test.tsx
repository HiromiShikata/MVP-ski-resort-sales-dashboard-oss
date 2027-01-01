import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_BASE_PATH } from "../../shared/app-path";
import RoleManagementScreen from "./index";

const tenantUrl = `${APP_BASE_PATH}/api/tenants`;

describe("RoleManagementScreen tenant loading", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("does not render a tenant selector when loading tenants is forbidden", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      if (String(input) === tenantUrl) {
        return Promise.resolve(Response.json({}, { status: 403 }));
      }
      return Promise.resolve(Response.json({ roles: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<RoleManagementScreen />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        tenantUrl,
        expect.objectContaining({ credentials: "same-origin" }),
      );
      expect(screen.getByRole("heading", { name: "権限管理" })).toBeTruthy();
    });

    expect(screen.queryByLabelText("テナント")).toBeNull();
  });

  it("renders the tenant selector with the first loaded tenant selected", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      if (String(input) === tenantUrl) {
        return Promise.resolve(
          Response.json({
            tenants: [
              { id: "tenant-1", name: "Tenant Alpha" },
              { id: "tenant-2", name: "Tenant Beta" },
            ],
          }),
        );
      }
      return Promise.resolve(Response.json({ roles: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<RoleManagementScreen />);

    const tenantSelector = await screen.findByLabelText("テナント");

    await waitFor(() =>
      expect((tenantSelector as HTMLSelectElement).value).toBe("tenant-1"),
    );
    expect((tenantSelector as HTMLSelectElement).options).toHaveLength(2);
    expect(screen.getByRole("option", { name: "Tenant Alpha" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Tenant Beta" })).toBeTruthy();
  });
});
