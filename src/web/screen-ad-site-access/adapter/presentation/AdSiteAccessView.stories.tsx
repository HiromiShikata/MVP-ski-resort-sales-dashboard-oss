import type { Meta, StoryObj } from "@storybook/react";
import { AdSiteAccessView, type AdSiteAccessChartData } from "./AdSiteAccessView";
import { adChannels } from "../../domain/ad-site-access-data";

const chartData: AdSiteAccessChartData = {
  label: "第1週",
  sessions: 3200,
  advanceTicketSales: 48,
  google: null,
  yahoo: null,
  meta: null,
  line: null,
  flyer: null,
};

const meta = {
  title: "AdSiteAccess/AdSiteAccessView",
  component: AdSiteAccessView,
  args: {
    channelFilter: "all",
    chartData: [chartData],
    lowestCostPerPurchase: null,
    onChannelFilterChange: () => undefined,
    rows: adChannels.map(({ id, name }) => ({
      channelId: id,
      channelName: name,
      cost: null,
      impressions: null,
      clicks: null,
      siteVisits: 0,
      advancePurchases: 0,
      costPerPurchase: null,
    })),
    salesLabel: "前売り購入（全体）",
    sessionsLabel: "サイト訪問（全体）",
    totalSpend: 150000,
    visibleChannels: adChannels,
  },
} satisfies Meta<typeof AdSiteAccessView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
