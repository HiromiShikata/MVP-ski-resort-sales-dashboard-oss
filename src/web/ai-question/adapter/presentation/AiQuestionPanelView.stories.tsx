import type { Meta, StoryObj } from "@storybook/react-vite";
import { AiQuestionPanelView } from "./AiQuestionPanelView";

const meta = {
  title: "AiQuestion/AiQuestionPanelView",
  component: AiQuestionPanelView,
  args: {
    open: true,
    state: { kind: "idle" },
    onOpen: () => undefined,
    onClose: () => undefined,
    onSubmit: () => undefined,
  },
} satisfies Meta<typeof AiQuestionPanelView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {};

export const Closed: Story = { args: { open: false } };

export const Loading: Story = { args: { state: { kind: "loading", question: "前年比は？" } } };

export const Answered: Story = {
  args: {
    state: { kind: "answered", question: "前年比は？", answer: "画面に表示された前年比の平均は、前年より高い値です。根拠は画面の前年比の数値です。" },
  },
};

export const Failed: Story = {
  args: { state: { kind: "failed", question: "来場者数は？", message: "本日の質問回数の上限に達しました。明日またお試しください" } },
};
