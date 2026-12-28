import type { Meta, StoryObj } from "@storybook/react";
import { RoleManagementView } from "./RoleManagementView";
const meta = { title: "RoleManagement/RoleManagementView", component: RoleManagementView } satisfies Meta<typeof RoleManagementView>;
export default meta;
export const Empty: StoryObj<typeof meta> = {};
