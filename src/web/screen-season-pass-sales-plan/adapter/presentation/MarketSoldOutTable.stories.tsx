import type { Meta, StoryObj } from "@storybook/react";
import { MarketSoldOutTable } from "./MarketSoldOutTable";

const meta = {
  title: "SeasonPassSalesPlan/MarketSoldOutTable",
  component: MarketSoldOutTable,
  args: { soldOut: [] },
} satisfies Meta<typeof MarketSoldOutTable>;

export default meta;
export const Empty: StoryObj<typeof meta> = {};
