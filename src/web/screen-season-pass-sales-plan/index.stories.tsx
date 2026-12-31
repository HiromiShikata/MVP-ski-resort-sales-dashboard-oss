import type { Meta, StoryObj } from "@storybook/react-vite";
import Screen from ".";
const meta = { title: "Screens/SeasonPassSalesPlan", component: Screen } satisfies Meta<typeof Screen>;
export default meta;
export const Empty: StoryObj<typeof Screen> = { args: { facilityId: "", periodDays: 7 } };
