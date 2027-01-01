import type { Meta, StoryObj } from "@storybook/react-vite";
import { LoginPage } from "./index";

const meta = {
  title: "Login/LoginPage",
  component: LoginPage,
  args: { onLoggedIn: () => undefined },
} satisfies Meta<typeof LoginPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
