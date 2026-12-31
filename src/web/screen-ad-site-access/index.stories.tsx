import type { Meta, StoryObj } from "@storybook/react-vite";
import AdSiteAccessScreen from "./index";

const meta = {
  title: "AdSiteAccess/AdSiteAccessScreen",
  component: AdSiteAccessScreen,
  args: { facilityId: "facility-a", periodDays: 30 },
} satisfies Meta<typeof AdSiteAccessScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
