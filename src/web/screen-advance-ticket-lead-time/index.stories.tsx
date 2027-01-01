import type { Meta, StoryObj } from "@storybook/react-vite";
import AdvanceTicketLeadTimeScreen from "./index";

const meta = {
  title: "AdvanceTicketLeadTime/AdvanceTicketLeadTimeScreen",
  component: AdvanceTicketLeadTimeScreen,
  args: { facilityId: "facility-a", periodDays: 7 },
} satisfies Meta<typeof AdvanceTicketLeadTimeScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ThirtyDays: Story = { args: { facilityId: "facility-b", periodDays: 30 } };
