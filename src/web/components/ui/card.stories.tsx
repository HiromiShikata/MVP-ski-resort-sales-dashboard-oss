import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card, CardContent, CardHeader, CardTitle } from "./card";

const meta = {
  title: "UI/Card",
  component: Card,
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithHeaderAndContent: Story = {
  render: () => (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>ログイン</CardTitle>
        <p className="text-sm text-muted-foreground">スキー場売上予測＆分析 ダッシュボード（プロトタイプ）</p>
      </CardHeader>
      <CardContent>
        <p className="text-sm">カードの本文</p>
      </CardContent>
    </Card>
  ),
};
