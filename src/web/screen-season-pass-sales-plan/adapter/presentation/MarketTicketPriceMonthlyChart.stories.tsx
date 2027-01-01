import type { Meta, StoryObj } from "@storybook/react-vite";
import { MarketTicketPriceMonthlyChart } from "./MarketTicketPriceMonthlyChart";

const meta = {
  title: "SeasonPassSalesPlan/MarketTicketPriceMonthlyChart",
  component: MarketTicketPriceMonthlyChart,
  args: {
    product: {
      listCount: 0,
      datedListCount: 0,
      undatedListCount: 0,
      sellerCount: 0,
      months: [],
      firstSaleMonth: [],
      priceLevelCount: [],
      withLimitCount: 0,
      withPerksCount: 0,
    },
  },
} satisfies Meta<typeof MarketTicketPriceMonthlyChart>;

export default meta;
export const Empty: StoryObj<typeof meta> = {};
