import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAdSiteAccessInput } from "./useAdSiteAccessInput";

describe("useAdSiteAccessInput", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("posts the selected channel and null paid metrics for organic access", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ records: [] }))
      .mockResolvedValueOnce(Response.json({ record: { id: "ad-organic" } }))
      .mockResolvedValueOnce(Response.json({ records: [] }));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useAdSiteAccessInput("facility-1"));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    act(() => {
      result.current.setRecordDate("2026-12-20");
      result.current.setChannel("organic");
      result.current.setSiteSessionCount("12");
    });
    await act(async () => {
      await result.current.submit();
    });

    expect(fetchMock.mock.calls[1][1]).toEqual(expect.objectContaining({
      method: "POST",
      body: expect.any(String),
    }));
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
      facilityId: "facility-1",
      recordDate: "2026-12-20",
      channel: "organic",
      adCostYen: null,
      impressionCount: null,
      clickCount: null,
      siteSessionCount: 12,
    });
  });
});
