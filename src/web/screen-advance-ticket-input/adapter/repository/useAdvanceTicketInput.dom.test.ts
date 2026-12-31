import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { useAdvanceTicketInput } from "./useAdvanceTicketInput";

const response = (body: unknown, status = 200) => Response.json(body, { status });
const savedRecord = { purchaseDate: "2026-12-01", usageDate: "2026-12-18", ticketType: "full_day", ticketCount: 2, amountYen: 12000 };

describe("useAdvanceTicketInput", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("does not request records when no facility is selected", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAdvanceTicketInput(""));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.records).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it("loads the advance ticket records of the selected facility", async () => {
    const fetchMock = vi.fn<(input: string) => Promise<Response>>(() => Promise.resolve(response({ records: [savedRecord] })));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAdvanceTicketInput("facility-1"));

    await waitFor(() => expect(result.current.records).toEqual([savedRecord]));
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${APP_BASE_PATH}/api/advance-tickets?facilityId=facility-1`);
  });

  it.each([
    {
      name: "server messages",
      fetchResult: () => Promise.resolve(response({ messages: ["施設が見つかりません"] }, 404)),
      expected: "施設が見つかりません",
    },
    {
      name: "network failure",
      fetchResult: () => Promise.reject(new Error("network")),
      expected: "network",
    },
  ])("reports the error for $name", async ({ fetchResult, expected }) => {
    vi.stubGlobal("fetch", vi.fn(fetchResult));

    const { result } = renderHook(() => useAdvanceTicketInput("facility-1"));

    await waitFor(() => expect(result.current.error).toBe(expected));
    expect(result.current.records).toEqual([]);
  });

  it("clears the records and the error when the facility is cleared", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ messages: ["読み込めません"] }, 500))
      .mockResolvedValueOnce(response({ records: [savedRecord] }));
    vi.stubGlobal("fetch", fetchMock);

    const { result, rerender } = renderHook(
      ({ facilityId }: { facilityId: string }) => useAdvanceTicketInput(facilityId),
      { initialProps: { facilityId: "facility-1" } },
    );
    await waitFor(() => expect(result.current.error).toBe("読み込めません"));

    rerender({ facilityId: "facility-2" });
    await waitFor(() => expect(result.current.records).toEqual([savedRecord]));
    expect(result.current.error).toBeNull();

    rerender({ facilityId: "" });
    expect(result.current.records).toEqual([]);
    expect(result.current.error).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("clears the entered fields after a successful submit", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ records: [] }))
      .mockResolvedValueOnce(response({ record: savedRecord }, 201))
      .mockResolvedValueOnce(response({ records: [savedRecord] }));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAdvanceTicketInput("facility-1"));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.records).toEqual([]));

    await act(async () => {
      result.current.setPurchaseDate("2026-12-01");
      result.current.setTicketCount("2");
    });
    await act(async () => {
      await result.current.submit();
    });

    expect(result.current.records).toEqual([savedRecord]);
    expect(result.current.purchaseDate).toBe("");
    expect(result.current.ticketCount).toBe("");
  });
});
