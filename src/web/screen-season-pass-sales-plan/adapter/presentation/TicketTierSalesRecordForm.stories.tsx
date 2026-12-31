import type { Meta, StoryObj } from "@storybook/react-vite";
import { TicketTierSalesRecordForm } from "./TicketTierSalesRecordForm";

const meta = {
  title: "SeasonPassSalesPlan/TicketTierSalesRecordForm",
  component: TicketTierSalesRecordForm,
  args: {
    facilityId: "",
    ticketType: "season_pass",
    onSubmit: async () => {},
  },
} satisfies Meta<typeof TicketTierSalesRecordForm>;

export default meta;
export const Empty: StoryObj<typeof meta> = {};
