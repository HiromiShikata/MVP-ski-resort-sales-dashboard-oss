
import { render, waitFor } from "@testing-library/react";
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
});
