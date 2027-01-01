import type { Meta, StoryObj } from "@storybook/react-vite";
import { RoleManagementView } from "./RoleManagementView";
const meta = { title: "RoleManagement/RoleManagementView", component: RoleManagementView } satisfies Meta<typeof RoleManagementView>;
export default meta;
export const Empty: StoryObj<typeof meta> = {};
export const ReleasedScreens: StoryObj<typeof meta> = {
  args: {
    releasedScreens: ["season-pass-sales-plan", "area-visitor-forecast"],
    roles: [
      {
        id: "role-1",
        name: "担当",
        kind: "custom",
        facilityScope: "assigned",
        permissions: [{ area: "season-pass-sales-plan", operation: "read" }],
      },
    ],
  },
};
