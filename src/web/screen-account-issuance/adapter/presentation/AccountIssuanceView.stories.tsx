import type { Meta, StoryObj } from "@storybook/react";
import { AccountIssuanceView } from "./AccountIssuanceView";
const meta = {
  title: "AccountIssuance/AccountIssuanceView",
  component: AccountIssuanceView,
} satisfies Meta<typeof AccountIssuanceView>;
export default meta;
export const Empty: StoryObj<typeof meta> = {
  args: {
    accounts: [],
    roles: [],
    facilities: [],
    loading: false,
    error: null,
    issued: null,
    csvResults: [],
    issue: async () => false,
    importCsv: async () => undefined,
    clearIssued: () => undefined,
  },
};
export const Loaded: StoryObj<typeof meta> = {
  args: {
    ...Empty.args,
    roles: [{ id: "role-1", name: "担当", facilityScope: "assigned" }],
    facilities: [{ id: "facility-1", name: "北の森" }],
    accounts: [
      {
        loginId: "staff",
        displayName: "山田太郎",
        roleId: "role-1",
        roleName: "担当",
        facilityIds: ["facility-1"],
        createdAt: "2026-12-01T00:00:00.000Z",
      },
    ],
  },
};
