import type { Meta, StoryObj } from "@storybook/react-vite";
import { Input } from "./input";

const meta = {
  title: "UI/Input",
  component: Input,
  args: { name: "loginId", autoComplete: "username" },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Password: Story = { args: { name: "password", type: "password", autoComplete: "current-password" } };
export const Disabled: Story = { args: { disabled: true } };
