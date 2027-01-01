import type { Meta, StoryObj } from "@storybook/react-vite";
import { FacilityRegistrationView } from "./FacilityRegistrationView";

const meta = { title: "FacilityRegistration/FacilityRegistrationView", component: FacilityRegistrationView } satisfies Meta<typeof FacilityRegistrationView>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Empty: Story = { args: { name: "", facilityType: "ski_resort", jmaAreaCode: "", facilities: [], submitting: false, error: null, onNameChange: () => undefined, onFacilityTypeChange: () => undefined, onJmaAreaCodeChange: () => undefined, onSubmit: async () => undefined } };
