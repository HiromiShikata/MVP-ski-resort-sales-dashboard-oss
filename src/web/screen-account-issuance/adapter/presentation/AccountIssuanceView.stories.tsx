import type { Meta, StoryObj } from "@storybook/react-vite";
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
    issued: [],
    csvResults: [],
    issue: async () => false,
    importCsv: async () => undefined,
    clearIssued: () => undefined,
  },
};
export const IssuedAccounts: StoryObj<typeof meta> = {
  args: {
    ...Empty.args,
    issued: [
      { loginId: "alpine-user-01", initialPassword: "Pine!4172" },
      { loginId: "alpine-user-02", initialPassword: "Snow!5836" },
      { loginId: "alpine-user-03", initialPassword: "Peak!6294" },
    ],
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
