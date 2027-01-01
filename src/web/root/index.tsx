import { HomePage } from "../home";
import { LoginPage } from "../login";
import { RootView } from "./adapter/presentation/RootView";
import { useCurrentSession } from "./adapter/repository/useCurrentSession";
import type { SettingsCard } from "../settings-cards";

export function RootPage({
  useSession = useCurrentSession,
  settingsCards,
}: {
  useSession?: typeof useCurrentSession;
  settingsCards?: readonly SettingsCard[];
}) {
  const { session, markAuthenticated, markAnonymous } = useSession();
  return (
    <RootView
      session={session}
      renderLogin={() => <LoginPage onLoggedIn={markAuthenticated} />}
      renderHome={(user) => <HomePage user={user} onLoggedOut={markAnonymous} settingsCards={settingsCards} />}
    />
  );
}
