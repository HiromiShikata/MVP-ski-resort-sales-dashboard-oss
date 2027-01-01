import type { Meta, StoryObj } from "@storybook/react-vite";
import { UnassignedAccountsSection } from "./UnassignedAccountsSection";

const meta = {
  title: "AccountIssuance/UnassignedAccountsSection",
  component: UnassignedAccountsSection,
  args: {
    accounts: [{ id: "user-1", loginId: "staff", displayName: "山田太郎" }],
    roles: [
      { id: "role-owner", name: "Owner", kind: "owner", facilityScope: "all" },
      { id: "role-assigned", name: "担当", kind: "custom", facilityScope: "assigned" },
    ],
    facilities: [
      { id: "facility-1", name: "北の森" },
      { id: "facility-2", name: "南の丘" },
    ],
    onAssign: () => undefined,
    error: null,
  },
} satisfies Meta<typeof UnassignedAccountsSection>;

export default meta;

export const Default: StoryObj<typeof meta> = {};

export const WithError: StoryObj<typeof meta> = {
  args: { error: "割り当てに失敗しました" },
};

export const NoAccount: StoryObj<typeof meta> = {
  args: { accounts: [] },
};
