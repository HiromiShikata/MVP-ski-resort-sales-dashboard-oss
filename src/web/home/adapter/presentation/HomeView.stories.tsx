import { screenEntries } from "../../domain/screens";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { facilityTypeOptions } from "../../../domain/facility";
import { HomeView } from "./HomeView";

const facilities = [{ id: "facility-1", name: "北の森" }];

const meta = {
  title: "Home/HomeView",
  component: HomeView,
  args: {
    user: { id: "user-1", loginId: "login-1", displayName: "利用者" },
    onLogout: () => undefined,
    logoutFailure: null,
    facilities,
    selectedFacilityId: "facility-1",
    onFacilityChange: () => undefined,
    facilityTypes: facilityTypeOptions,
    selectedFacilityTypeId: "ski_resort",
    onFacilityTypeChange: () => undefined,
    screens: screenEntries,
    activeScreenKey: "facility-comparison" as const,
    onSelectScreen: () => undefined,
    periodDays: 7 as const,
    onPeriodChange: () => undefined,
    content: null,
  },
} satisfies Meta<typeof HomeView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LogoutFailed: Story = { args: { logoutFailure: "communication_failed" } };
export const FacilityRegistration: Story = { args: { activeScreenKey: "facility-registration" } };
