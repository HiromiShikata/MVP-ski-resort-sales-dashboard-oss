import type { Meta, StoryObj } from "@storybook/react-vite";
import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
import publicMarket from "../../../../worker/public-data/market-ticket-price.json";
import publicArea from "../../../../worker/public-data/area-visitor-forecast.json";
import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import { averageVisitorsByMonth } from "../../../../domain/area-visitor-forecast/monthly-visitor-average";
import { MarketSummary } from "./MarketSummary";

const market = publicMarket as unknown as MarketTicketPrice;

const meta = {
  title: "SeasonPassSalesPlan/MarketSummary",
  component: MarketSummary,
  args: {
    product: market.products.season_pass,
    ticketLabel: "シーズン券",
    season: market.season,
    checkedAt: market.checkedAt,
    visitorAverages: averageVisitorsByMonth(
      (publicArea as unknown as AreaVisitorForecast).history,
    ),
  },
} satisfies Meta<typeof MarketSummary>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
