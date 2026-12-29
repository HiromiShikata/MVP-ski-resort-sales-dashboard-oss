import type { Meta, StoryObj } from "@storybook/react";
import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
import publicMarket from "../../../../worker/public-data/market-ticket-price.json";
import { MarketSummary } from "./MarketSummary";

const market = publicMarket as unknown as MarketTicketPrice;

const meta = {
  title: "SeasonPassSalesPlan/MarketSummary",
  component: MarketSummary,
  args: {
    product: market.products.season_pass,
    season: market.season,
    checkedAt: market.checkedAt,
  },
} satisfies Meta<typeof MarketSummary>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
