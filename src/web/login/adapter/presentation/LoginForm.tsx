import { useState, type FormEvent } from "react";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import type { LoginFailure } from "../../domain/login-result";

const failureMessages: Record<LoginFailure, string> = {
  invalid_credentials: "IDまたはパスワードが正しくありません。",
  communication_failed: "通信に失敗しました。時間をおいて再度お試しください。",
};

export function LoginForm({
  submitting,
  failure,
  onSubmit,
}: {
  submitting: boolean;
  failure: LoginFailure | null;
  onSubmit: (loginId: string, password: string) => void;
}) {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(loginId, password);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>ログイン</CardTitle>
          <p className="text-sm text-muted-foreground">スキー場売上予測＆分析 ダッシュボード（プロトタイプ）</p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit} aria-label="ログインフォーム">
            <div className="space-y-2">
              <Label htmlFor="login-id">ID</Label>
              <Input id="login-id" name="loginId" autoComplete="username" value={loginId} onChange={(event) => setLoginId(event.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="login-password">パスワード</Label>
              <Input id="login-password" name="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </div>
            {failure !== null && (
              <p role="alert" className="text-sm text-red-600">
                {failureMessages[failure]}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={submitting}>
              ログイン
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
