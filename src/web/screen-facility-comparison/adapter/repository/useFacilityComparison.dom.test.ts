import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFacilityComparisonState } from "./useFacilityComparison";

describe("useFacilityComparisonState", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("requests nothing and reports no loading when no facility is selected", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useFacilityComparisonState(""));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current).toEqual({ records: [], advanceTickets: [], advanceTicketUnavailableFacilityIds: [], isLoading: false, loadError: null, loadedFacilityId: null });
  });
});
