import type { Meta, StoryObj } from "@storybook/react-vite";
import FacilityComparisonScreen from "./index";

const meta = {
  title: "FacilityComparison/FacilityComparisonScreen",
  component: FacilityComparisonScreen,
  args: { facilityId: "facility-a", periodDays: 7 },
} satisfies Meta<typeof FacilityComparisonScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ThirtyDays: Story = { args: { facilityId: "facility-b", periodDays: 30 } };
