import type { Meta, StoryObj } from "@storybook/react-vite";
import type { SessionState } from "./domain/session-state";
import { RootPage } from "./index";
import type { useCurrentSession } from "./adapter/repository/useCurrentSession";

function stubSession(session: SessionState): typeof useCurrentSession {
  return () => ({ session, markAuthenticated: () => undefined, markAnonymous: () => undefined });
}

const meta = {
  title: "Root/RootPage",
  component: RootPage,
  args: { useSession: stubSession({ kind: "checking" }) },
} satisfies Meta<typeof RootPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Checking: Story = {};
export const Anonymous: Story = { args: { useSession: stubSession({ kind: "anonymous" }) } };
export const Authenticated: Story = {
  args: {
    useSession: stubSession({ kind: "authenticated", user: { id: "user-1", loginId: "login-1", displayName: "利用者" } }),
  },
};
export const Failed: Story = { args: { useSession: stubSession({ kind: "failed" }) } };
