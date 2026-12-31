import type { Meta, StoryObj } from "@storybook/react-vite";
import { SettingsView } from "./SettingsView";

const meta = { title: "Settings/SettingsView", component: SettingsView } satisfies Meta<typeof SettingsView>;
export default meta;
export const Empty: StoryObj<typeof meta> = {};
