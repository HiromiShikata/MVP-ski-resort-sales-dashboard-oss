import type { Meta, StoryObj } from "@storybook/react-vite";
import { hakubaAreaTourismVisitors } from "../../../../domain/tourism/hakuba-area-tourism-visitors";
import { hakubaObservationMonths } from "../../../../domain/weather/hakuba-observation-monthly";
import { summarizeSeasons } from "../../domain/hakuba-snow-tourism";
import { HakubaSnowTourismView } from "./HakubaSnowTourismView";

const meta = {
  title: "HakubaSnowTourism/HakubaSnowTourismView",
  component: HakubaSnowTourismView,
  args: {
    seasons: summarizeSeasons(hakubaObservationMonths),
    observationMonths: hakubaObservationMonths,
    tourismRecords: hakubaAreaTourismVisitors,
    checkedOn: "2026-12-29",
  },
} satisfies Meta<typeof HakubaSnowTourismView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
