import { cleanup, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "../../domain/auth/permission";
import type { WebFacility } from "../domain/facility";
import FacilityComparisonScreen from "./index";

const owner: Role = {
  id: "role-owner",
  name: "所有者",
  kind: "owner",
  facilityScope: "all",
  permissions: [],
};

const selectedFacility: WebFacility = {
  id: "facility-selected",
  name: "北山エリア",
  facilityType: "ski_resort",
  jmaAreaCode: "200000",
  createdAtIso: "2026-12-01T00:00:00.000Z",
};

const otherFacility: WebFacility = {
  id: "facility-other",
  name: "南谷エリア",
  facilityType: "ski_resort",
  jmaAreaCode: "150000",
  createdAtIso: "2026-12-01T00:00:00.000Z",
};

const selectedFacilitySales = {
  id: "sales-selected",
  date: "2026-12-01",
  facilityId: selectedFacility.id,
  category: "liftTicket",
  salesYen: 1234567,
  visitorCount: 123,
  createdAtIso: "2026-12-01T00:00:00.000Z",
};

const otherFacilitySales = {
  id: "sales-other",
  date: "2026-12-30",
  facilityId: otherFacility.id,
  category: "liftTicket",
  salesYen: 2345678,
  visitorCount: 234,
  createdAtIso: "2026-12-30T00:00:00.000Z",
};

function stubFacilityRecords(recordsByFacility: Readonly<Record<string, readonly object[]>>): void {
  vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => {
    const url = new URL(String(input), "https://example.test");
    const facilityId = url.searchParams.get("facilityId") ?? "";
    const records = url.pathname.endsWith("/sales-records") ? recordsByFacility[facilityId] ?? [] : [];
    return Promise.resolve(Response.json({ records }));
  }));
}

function stubDom(): void {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
}

describe("FacilityComparisonScreen registration guidance", () => {
  beforeEach(stubDom);
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("shows the facility registration guidance when facilities are loaded and none exist", async () => {
    stubFacilityRecords({});

    render(
      <FacilityComparisonScreen
        facilityId=""
        periodDays={7}
        facilities={[]}
        facilitiesLoaded
        role={owner}
        registrationGuidanceReleased
      />,
    );

    expect(await screen.findByText("施設と売上を登録すると、施設ごとの売上と来場者数を表示できます。"))
      .toBeInTheDocument();
    expect(screen.getByRole("button", { name: "施設の登録" })).toBeInTheDocument();
  });

  it("shows sales registration guidance only for the selected facility with no sales", async () => {
    const onExampleQuestionsChange = vi.fn();
    stubFacilityRecords({ [otherFacility.id]: [otherFacilitySales] });

    render(
      <FacilityComparisonScreen
        facilityId={selectedFacility.id}
        periodDays={7}
        facilities={[selectedFacility, otherFacility]}
        facilitiesLoaded
        onExampleQuestionsChange={onExampleQuestionsChange}
        role={owner}
        registrationGuidanceReleased
      />,
    );

    expect(await screen.findByText("売上を登録すると、施設ごとの売上と来場者数を表示できます。"))
      .toBeInTheDocument();
    expect(screen.getByRole("button", { name: "売上の登録" })).toBeInTheDocument();
    await waitFor(() => expect(onExampleQuestionsChange).toHaveBeenCalled());
    expect(onExampleQuestionsChange.mock.calls.every(([questions]) => questions.length === 0)).toBe(true);
  });

  it("does not show no-sales guidance when the selected facility has an older sales record", async () => {
    const onExampleQuestionsChange = vi.fn();
    stubFacilityRecords({
      [selectedFacility.id]: [selectedFacilitySales],
      [otherFacility.id]: [otherFacilitySales],
    });

    render(
      <FacilityComparisonScreen
        facilityId={selectedFacility.id}
        periodDays={7}
        facilities={[selectedFacility, otherFacility]}
        facilitiesLoaded
        onExampleQuestionsChange={onExampleQuestionsChange}
        role={owner}
        registrationGuidanceReleased
      />,
    );

    await waitFor(() => expect(onExampleQuestionsChange.mock.calls.at(-1)?.[0]).toHaveLength(3));
    expect(screen.queryByText("売上を登録すると、施設ごとの売上と来場者数を表示できます。")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "売上の登録" })).not.toBeInTheDocument();
  });
});
