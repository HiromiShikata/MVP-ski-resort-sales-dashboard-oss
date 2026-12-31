import type { Meta, StoryObj } from "@storybook/react-vite";
import { VisitorPeakMonthsTable } from "./VisitorPeakMonthsTable";

const meta = {
  title: "SeasonPassSalesPlan/VisitorPeakMonthsTable",
  component: VisitorPeakMonthsTable,
  args: {
    averages: [
      { month: 2, averageThousand: 262.4 },
      { month: 1, averageThousand: 261 },
      { month: 3, averageThousand: 147.2 },
      { month: 12, averageThousand: 104.5 },
    ],
    period: "2016-17〜2025-26 シーズン",
  },
} satisfies Meta<typeof VisitorPeakMonthsTable>;

export default meta;

export const Standard: StoryObj<typeof meta> = {};

export const NoData: StoryObj<typeof meta> = {
  args: { averages: [], period: null },
};
