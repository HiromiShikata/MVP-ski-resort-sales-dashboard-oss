import type { Meta, StoryObj } from "@storybook/react-vite";
import { Label } from "./label";

const meta = {
  title: "UI/Label",
  component: Label,
  args: { children: "ID", htmlFor: "login-id" },
} satisfies Meta<typeof Label>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Password: Story = { args: { children: "パスワード", htmlFor: "login-password" } };
