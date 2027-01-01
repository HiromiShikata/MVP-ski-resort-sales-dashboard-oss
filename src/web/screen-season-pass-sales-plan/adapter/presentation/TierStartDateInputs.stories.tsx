import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  TierStartDateInputs,
  type TierStartDateInputsProps,
} from "./TierStartDateInputs";

const args: TierStartDateInputsProps = {
  tiers: [
    { tierName: "早期販売", recordedStart: "2026-10-01" },
    { tierName: "通常販売", recordedStart: "2026-11-01" },
  ],
  starts: { 早期販売: "2026-10-01", 通常販売: "2026-11-01" },
  onChange: () => undefined,
};

const meta = {
  title: "販売計画/段階開始日",
  component: TierStartDateInputs,
  args,
} satisfies Meta<typeof TierStartDateInputs>;

export default meta;
export const Standard: StoryObj<typeof meta> = {};
