import type { Meta, StoryObj } from "@storybook/react-vite";
import { LoginForm } from "./LoginForm";

const meta = {
  title: "Login/LoginForm",
  component: LoginForm,
  args: { submitting: false, failure: null, onSubmit: () => undefined },
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {};
export const Submitting: Story = { args: { submitting: true } };
export const InvalidCredentials: Story = { args: { failure: "invalid_credentials" } };
export const CommunicationFailed: Story = { args: { failure: "communication_failed" } };
