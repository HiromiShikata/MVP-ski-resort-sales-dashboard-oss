import type { Meta, StoryObj } from "@storybook/react-vite";
import { AdSiteAccessInputView } from "./AdSiteAccessInputView";

const meta = { title: "AdSiteAccessInput/AdSiteAccessInputView", component: AdSiteAccessInputView } satisfies Meta<typeof AdSiteAccessInputView>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Empty: Story = { args: { facilityId: "", recordDate: "", adCostYen: "", impressionCount: "", clickCount: "", siteSessionCount: "", facilities: [], records: [], submitting: false, error: null, onFacilityChange: () => undefined, onRecordDateChange: () => undefined, onAdCostYenChange: () => undefined, onImpressionCountChange: () => undefined, onClickCountChange: () => undefined, onSiteSessionCountChange: () => undefined, onSubmit: async () => undefined } };
