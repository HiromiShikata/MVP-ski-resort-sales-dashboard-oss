import type { Meta, StoryObj } from "@storybook/react-vite";
import { MarketTicketPriceMonthlyTable } from "./MarketTicketPriceMonthlyTable";

const meta = {
  title: "SeasonPassSalesPlan/MarketTicketPriceMonthlyTable",
  component: MarketTicketPriceMonthlyTable,
  args: { months: [] },
} satisfies Meta<typeof MarketTicketPriceMonthlyTable>;

export default meta;
export const Empty: StoryObj<typeof meta> = {};
