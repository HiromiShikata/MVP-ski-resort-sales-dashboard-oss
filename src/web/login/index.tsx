import type { AuthUserView } from "../domain/auth-user";
import { LoginForm } from "./adapter/presentation/LoginForm";
import { useLogin } from "./adapter/repository/useLogin";

export function LoginPage({ onLoggedIn }: { onLoggedIn: (user: AuthUserView) => void }) {
  const { submit, submitting, failure } = useLogin(onLoggedIn);
  return <LoginForm submitting={submitting} failure={failure} onSubmit={submit} />;
}
