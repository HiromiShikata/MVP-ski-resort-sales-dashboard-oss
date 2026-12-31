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
      advancePurchaseCount: null,
    });
  });

  it("posts a registered advance purchase count for a paid channel and null when it is left empty", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ records: [] }))
      .mockResolvedValueOnce(Response.json({ record: { id: "ad-google" } }))
      .mockResolvedValueOnce(Response.json({ records: [] }))
      .mockResolvedValueOnce(Response.json({ record: { id: "ad-google-2" } }))
      .mockResolvedValueOnce(Response.json({ records: [] }));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useAdSiteAccessInput("facility-1"));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    act(() => {
      result.current.setRecordDate("2026-12-20");
      result.current.setChannel("google");
      result.current.setAdCostYen("5000");
      result.current.setImpressionCount("900");
      result.current.setClickCount("40");
      result.current.setSiteSessionCount("30");
      result.current.setAdvancePurchaseCount("3");
    });
    await act(async () => {
      await result.current.submit();
    });
    act(() => {
      result.current.setRecordDate("2026-12-27");
      result.current.setAdCostYen("5000");
      result.current.setImpressionCount("900");
      result.current.setClickCount("40");
      result.current.setSiteSessionCount("30");
      result.current.setAdvancePurchaseCount("");
    });
    await act(async () => {
      await result.current.submit();
    });

    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual(expect.objectContaining({ channel: "google", advancePurchaseCount: 3 }));
    expect(JSON.parse(String(fetchMock.mock.calls[3][1]?.body))).toEqual(expect.objectContaining({ channel: "google", advancePurchaseCount: null }));
  });
});
