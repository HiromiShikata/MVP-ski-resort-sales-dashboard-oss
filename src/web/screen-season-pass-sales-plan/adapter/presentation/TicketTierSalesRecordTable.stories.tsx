import type { Meta, StoryObj } from "@storybook/react-vite";
import { TicketTierSalesRecordTable } from "./TicketTierSalesRecordTable";

const meta = {
  title: "SeasonPassSalesPlan/TicketTierSalesRecordTable",
  component: TicketTierSalesRecordTable,
  args: { records: [] },
} satisfies Meta<typeof TicketTierSalesRecordTable>;

export default meta;
export const Empty: StoryObj<typeof meta> = {};
