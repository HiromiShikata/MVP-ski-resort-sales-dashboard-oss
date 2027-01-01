import type { Meta, StoryObj } from "@storybook/react-vite";
import { RegistrationGuidance } from "./RegistrationGuidance";

const meta = {
  title: "Components/RegistrationGuidance",
  component: RegistrationGuidance,
  args: {
    message: "売上を登録すると、日別・週別の売上と天気を表示できます。",
    action: { label: "売上の登録", onClick: () => undefined },
  },
} satisfies Meta<typeof RegistrationGuidance>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithAction: Story = {};
export const WithoutAction: Story = { args: { action: null } };
