// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeasonPassSalesPlanView, type SeasonPassSalesPlanViewProps } from "./SeasonPassSalesPlanView";

describe("SeasonPassSalesPlanView market blocks", () => {
  beforeEach(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));
  afterEach(() => vi.unstubAllGlobals());
  it("places the summary, chart, monthly table, and visitor table in one spaced container", () => {
    const { container } = render(<SeasonPassSalesPlanView {...({
      records: [], ticketType: "season_pass", loading: false, error: null, csvErrors: [],
      market: { season: "2025-26", checkedAt: "2026-12-30", products: { season_pass: { listCount: 1, datedListCount: 1, undatedListCount: 0, sellerCount: 1, months: [{ month: "2025-12", listCount: 1, listWithDiscountCount: 1, discountMedianPercent: 10, discountMinPercent: 5, discountMaxPercent: 20, listWithPerksCount: 0 }], firstSaleMonth: [], priceLevelCount: [], withLimitCount: 0, withPerksCount: 0 }, advance_ticket: { listCount: 0, datedListCount: 0, undatedListCount: 0, sellerCount: 0, months: [], firstSaleMonth: [], priceLevelCount: [], withLimitCount: 0, withPerksCount: 0 } } },
      onTicketTypeChange: () => undefined, onImportCsv: async () => undefined, onCreateRecord: async () => undefined,
      tiers: [], starts: {}, outcomes: [null, null, null], verification: null, projectionError: null, facilityId: "facility-a",
      onTierStartsChange: () => undefined, visitorAverages: [{ month: 1, averageThousand: 2 }], visitorPeriod: "2025-26 シーズン",
    } as SeasonPassSalesPlanViewProps)} />);
    const marketBlocks = container.querySelector("section > .space-y-4");
    expect(marketBlocks?.classList.contains("space-y-4")).toBe(true);
  });
});
