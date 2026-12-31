import type { Meta, StoryObj } from "@storybook/react-vite";
import { AdvanceTicketInputView } from "./AdvanceTicketInputView";

const meta = { title: "AdvanceTicketInput/AdvanceTicketInputView", component: AdvanceTicketInputView } satisfies Meta<typeof AdvanceTicketInputView>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Empty: Story = { args: { facilityId: "", purchaseDate: "", usageDate: "", ticketType: "full_day", ticketCount: "", amountYen: "", facilities: [], records: [], submitting: false, error: null, onFacilityChange: () => undefined, onPurchaseDateChange: () => undefined, onUsageDateChange: () => undefined, onTicketTypeChange: () => undefined, onTicketCountChange: () => undefined, onAmountYenChange: () => undefined, onSubmit: async () => undefined } };
