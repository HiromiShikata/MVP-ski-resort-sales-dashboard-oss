import type { Meta, StoryObj } from "@storybook/react-vite";
import { TicketTierSalesRecordCsvForm } from "./TicketTierSalesRecordCsvForm";

const meta = {
  title: "SeasonPassSalesPlan/TicketTierSalesRecordCsvForm",
  component: TicketTierSalesRecordCsvForm,
  args: { errors: [], onSubmit: async () => {} },
} satisfies Meta<typeof TicketTierSalesRecordCsvForm>;

export default meta;
export const Empty: StoryObj<typeof meta> = {};
