import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProjectionVerificationTable } from "./ProjectionVerificationTable";

const meta = {
  title: "SeasonPassSalesPlan/ProjectionVerificationTable",
  component: ProjectionVerificationTable,
  args: { verification: null },
} satisfies Meta<typeof ProjectionVerificationTable>;

export default meta;
export const Empty: StoryObj<typeof meta> = {};
