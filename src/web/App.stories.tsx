import { screenEntries } from "./home/domain/screens";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "./App";
import { facilityTypeOptions } from "./domain/facility";
import { HomeView } from "./home/adapter/presentation/HomeView";
import { LoginForm } from "./login/adapter/presentation/LoginForm";

const facilities = [{ id: "facility-1", name: "北の森" }];

const meta = {
  title: "App/App",
  component: App,
  args: {
    session: { kind: "anonymous" },
    renderLogin: () => <LoginForm submitting={false} failure={null} onSubmit={() => undefined} />,
    renderHome: (user) => <HomeView
        user={user}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={facilities}
        selectedFacilityId="facility-1"
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
  },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Checking: Story = { args: { session: { kind: "checking" } } };
export const Failed: Story = { args: { session: { kind: "failed" } } };
export const Anonymous: Story = { args: { session: { kind: "anonymous" } } };
export const Authenticated: Story = {
  args: { session: { kind: "authenticated", user: { id: "user-1", loginId: "login-1", displayName: "利用者" } } },
};
