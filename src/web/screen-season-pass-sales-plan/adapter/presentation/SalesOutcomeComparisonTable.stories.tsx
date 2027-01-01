import type { Meta, StoryObj } from "@storybook/react-vite";
import { SalesOutcomeComparisonTable } from "./SalesOutcomeComparisonTable";

const meta = {
  title: "SeasonPassSalesPlan/SalesOutcomeComparisonTable",
  component: SalesOutcomeComparisonTable,
  args: { outcomes: [] },
} satisfies Meta<typeof SalesOutcomeComparisonTable>;

export default meta;
export const Empty: StoryObj<typeof meta> = {};
