
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdSiteAccessScreen from "./index";

describe("AdSiteAccessScreen", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("does not request facility-scoped data when no facility is selected", async () => {
    const fetchMock = vi.fn();
    fetchMock.mockResolvedValue(Response.json({ records: [] }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    render(<AdSiteAccessScreen facilityId="" periodDays={7} />);
    await waitFor(() => expect(fetchMock).not.toHaveBeenCalled());
  });

  it("shows the registered spend even when another week has no record", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("sales-records")) return Promise.resolve(Response.json({ records: [] }));
      if (url.includes("ad-site-access")) return Promise.resolve(Response.json({ records: [{ id: "ad-1", facilityId: "facility-1", recordDate: "2026-12-20", channel: "google", adCostYen: 5000, impressionCount: 100, clickCount: 10, siteSessionCount: 20, createdAtIso: "2026-12-20T00:00:00.000Z", updatedAtIso: "2026-12-20T00:00:00.000Z" }] }));
      return Promise.resolve(Response.json({ records: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

    render(<AdSiteAccessScreen facilityId="facility-1" periodDays={21} />);

    await waitFor(() => expect(screen.getByText("0.5万円")).toBeTruthy());
  });
});
