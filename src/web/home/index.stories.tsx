import type { Meta, StoryObj } from "@storybook/react-vite";
import { HomePage } from "./index";

const meta = {
  title: "Home/HomePage",
  component: HomePage,
  args: {
    user: { id: "user-1", loginId: "login-1", displayName: "利用者" },
    onLoggedOut: () => undefined,
  },
} satisfies Meta<typeof HomePage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
