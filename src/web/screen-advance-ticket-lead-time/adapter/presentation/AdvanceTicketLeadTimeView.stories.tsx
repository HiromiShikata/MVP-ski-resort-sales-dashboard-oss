import type { Meta, StoryObj } from "@storybook/react-vite";
import { buildAdvanceTicketLeadTimeData } from "../../domain/advanceTicketLeadTimeData";
import { AdvanceTicketLeadTimeView } from "./AdvanceTicketLeadTimeView";

const meta = {
  title: "AdvanceTicketLeadTime/AdvanceTicketLeadTimeView",
  component: AdvanceTicketLeadTimeView,
  args: { data: buildAdvanceTicketLeadTimeData("facility-a", 7, []) },
} satisfies Meta<typeof AdvanceTicketLeadTimeView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const BelowLastSeason: Story = { args: { data: buildAdvanceTicketLeadTimeData("facility-b", 30, []) } };
