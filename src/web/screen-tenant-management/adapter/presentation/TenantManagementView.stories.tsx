import type { Meta, StoryObj } from "@storybook/react";
import { TenantManagementView } from "./TenantManagementView";
const meta = { title: "TenantManagement/TenantManagementView", component: TenantManagementView } satisfies Meta<typeof TenantManagementView>;
export default meta;
export const Empty: StoryObj<typeof meta> = { args: { tenants: [], loading: false, error: null, create: async () => false } };
export const Loaded: StoryObj<typeof meta> = { args: { tenants: [{ id: "tenant-1", name: "Example Operator" }], loading: false, error: null, create: async () => true } };
