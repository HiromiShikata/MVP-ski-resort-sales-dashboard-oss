import type { Meta, StoryObj } from "@storybook/react-vite";
import { facilityComparisonAggregate } from "../repository/facility-comparison-aggregation";
import { FacilityComparisonView } from "./FacilityComparisonView";

const meta = {
  title: "FacilityComparison/FacilityComparisonView",
  component: FacilityComparisonView,
  args: { comparison: facilityComparisonAggregate("", 7, []) },
} satisfies Meta<typeof FacilityComparisonView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ThirtyDaysEmpty: Story = { args: { comparison: facilityComparisonAggregate("", 30, []) } };

export const NinetyDaysEmpty: Story = { args: { comparison: facilityComparisonAggregate("", 90, []) } };
