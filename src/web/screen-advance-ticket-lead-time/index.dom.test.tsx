
import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdvanceTicketLeadTimeScreen from "./index";

describe("AdvanceTicketLeadTimeScreen", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("does not request tickets when no facility is selected", async () => {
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
    render(<AdvanceTicketLeadTimeScreen facilityId="" periodDays={7} />);
    await waitFor(() => expect(fetchMock).not.toHaveBeenCalled());
  });
});
