
import { render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdvanceTicketLeadTimeScreen from "./index";
import { AdvanceTicketLeadTimeView } from "./adapter/presentation/AdvanceTicketLeadTimeView";
import { buildAdvanceTicketLeadTimeData } from "./domain/advanceTicketLeadTimeData";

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

  it("shows registration guidance in the empty state and keeps the screen heading", () => {
    const html = renderToStaticMarkup(
      <AdvanceTicketLeadTimeView
        data={buildAdvanceTicketLeadTimeData("facility-1", 7, [])}
        registrationAction={{ label: "前売り券の入力", onClick: () => undefined }}
      />,
    );

    expect(html).toContain("前売り券のリードタイム");
    expect(html).toContain("前売り券を入力すると、購入タイミングと累計の推移を表示できます。");
    expect(html).toContain("前売り券の入力");
  });
});
