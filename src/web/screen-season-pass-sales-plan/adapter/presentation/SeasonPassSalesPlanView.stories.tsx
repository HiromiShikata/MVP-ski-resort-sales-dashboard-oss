import type { Meta, StoryObj } from "@storybook/react-vite";
import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
import type {
  ProjectionVerification,
  SalesOutcome,
} from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-plan";
import type { TicketTierSalesRecord } from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-record";
import publicArea from "../../../../worker/public-data/area-visitor-forecast.json";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import { averageVisitorsByMonth } from "../../../../domain/area-visitor-forecast/monthly-visitor-average";
import {
  SeasonPassSalesPlanView,
  type SeasonPassSalesPlanViewProps,
} from "./SeasonPassSalesPlanView";

const records: TicketTierSalesRecord[] = [
  {
    id: "記録-001",
    facilityId: "施設コード-001",
    ticketType: "season_pass",
    season: "2026-27",
    tierName: "早期販売",
    saleDate: "2026-10-01",
    priceYen: 42000,
    perks: "食事券",
    ticketCount: 18,
    quantityLimit: 120,
    createdAt: "2026-10-01T00:00:00Z",
  },
  {
    id: "記録-002",
    facilityId: "施設コード-001",
    ticketType: "season_pass",
    season: "2026-27",
    tierName: "通常販売",
    saleDate: "2026-11-01",
    priceYen: 48000,
    perks: "",
    ticketCount: 12,
    quantityLimit: 120,
    createdAt: "2026-11-01T00:00:00Z",
  },
];

const market: MarketTicketPrice = {
  season: "2026-27",
  checkedAt: "2026-12-28T00:00:00Z",
  products: {
    season_pass: {
      listCount: 147,
      datedListCount: 96,
      undatedListCount: 51,
      sellerCount: 110,
      months: [
        {
          month: "2026-10",
          listCount: 70,
          listWithDiscountCount: 66,
          discountMedianPercent: 18.2,
          discountMinPercent: 4,
          discountMaxPercent: 40,
          listWithPerksCount: 53,
        },
      ],
      firstSaleMonth: [{ month: "2026-03", listCount: 5 }],
      priceLevelCount: [],
      withLimitCount: 35,
      withPerksCount: 53,
    },
    advance_ticket: {
      listCount: 84,
      datedListCount: 84,
      undatedListCount: 0,
      sellerCount: 72,
      months: [],
      firstSaleMonth: [],
      priceLevelCount: [],
      withLimitCount: 12,
      withPerksCount: 28,
    },
  },
};

const outcomes: (SalesOutcome | null)[] = [
  {
    soldOutDate: null,
    totalCount: 30,
    salesYen: 1416000,
    remainingUnits: 90,
    unitsPerDayByTier: { 早期販売: 18, 通常販売: 12 },
    cumulativeUnitsSold: [18, 30],
  },
];

const verification: ProjectionVerification = {
  latestSeason: "2026-27",
  previousSeason: "2025-26",
  actual: { totalCount: 30, salesYen: 1416000 },
  byDay: { countDifferencePercent: 4.2, salesDifferencePercent: 3.8 },
  byTier: { countDifferencePercent: 2.1, salesDifferencePercent: 1.7 },
};

const args: SeasonPassSalesPlanViewProps = {
  records,
  ticketType: "season_pass",
  market,
  loading: false,
  error: null,
  csvErrors: [],
  onTicketTypeChange: () => undefined,
  onImportCsv: async () => undefined,
  onCreateRecord: async () => undefined,
  tiers: [
    { tierName: "早期販売", recordedStart: "2026-10-01" },
    { tierName: "通常販売", recordedStart: "2026-11-01" },
  ],
  starts: { 早期販売: "2026-10-01", 通常販売: "2026-11-01" },
  outcomes,
  verification,
  projectionError: null,
  facilityId: "施設コード-001",
  onTierStartsChange: () => undefined,
  visitorAverages: averageVisitorsByMonth(
    (publicArea as unknown as AreaVisitorForecast).history,
  ),
  visitorPeriod: "2016-17〜2025-26 シーズン",
};

const meta = {
  title: "販売計画/シーズン券販売計画",
  component: SeasonPassSalesPlanView,
  args,
} satisfies Meta<typeof SeasonPassSalesPlanView>;

export default meta;
export const Standard: StoryObj<typeof meta> = {};
