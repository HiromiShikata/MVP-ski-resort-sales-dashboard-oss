import { HomePage } from "../home";
import { LoginPage } from "../login";
import { RootView } from "./adapter/presentation/RootView";
import { useCurrentSession } from "./adapter/repository/useCurrentSession";

export function RootPage({ useSession = useCurrentSession }: { useSession?: typeof useCurrentSession }) {
  const { session, markAuthenticated, markAnonymous } = useSession();
  return (
    <RootView
      session={session}
      renderLogin={() => <LoginPage onLoggedIn={markAuthenticated} />}
      renderHome={(user) => <HomePage user={user} onLoggedOut={markAnonymous} />}
    />
  );
}
