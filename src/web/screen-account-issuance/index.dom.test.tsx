
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AccountIssuancePage from "./index";

describe("AccountIssuancePage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("loads every account issuance view prop from the management APIs", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/tenants"))
        return Promise.resolve(Response.json({ tenants: [{ id: "tenant-1", name: "Tenant 1" }] }));
      if (url.includes("/api/accounts"))
        return Promise.resolve(Response.json({ accounts: [] }));
      if (url.includes("/api/roles"))
        return Promise.resolve(Response.json({ roles: [{ id: "role-1", name: "Staff", facilityScope: "assigned" }] }));
      if (url.includes("/api/facilities"))
        return Promise.resolve(Response.json({ facilities: [{ id: "facility-1", name: "North" }] }));
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AccountIssuancePage />);

    await waitFor(() => expect(screen.getByRole("option", { name: "Staff" })).toBeTruthy());
    fireEvent.change(screen.getByRole("combobox", { name: "ロール" }), {
      target: { value: "role-1" },
    });
    await waitFor(() => expect(screen.getByText("North")).toBeTruthy());
    expect(screen.getByRole("heading", { name: "アカウント発行" })).toBeTruthy();
  });
});
