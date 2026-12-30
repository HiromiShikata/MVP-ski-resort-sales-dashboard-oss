import { useEffect, useRef, useState } from "react";
import type { AuthUserView } from "../domain/auth-user";
import { AiQuestionPanelView } from "../ai-question/adapter/presentation/AiQuestionPanelView";
import { readScreenContext } from "../ai-question/adapter/presentation/readScreenContext";
import { sendsScreenContext } from "../ai-question/domain/ai-question-screen-context";
import { useAiQuestionPanel } from "../ai-question/adapter/repository/useAiQuestionPanel";
import { HomeView } from "./adapter/presentation/HomeView";
import { useFacilities } from "./adapter/repository/useFacilities";
import { useSalesRegistrationStatus } from "./adapter/repository/useSalesRegistrationStatus";
import { useLogout } from "./adapter/repository/useLogout";
import {
  defaultPeriodDays,
  defaultScreenKey,
  screenEntries,
  type PeriodDays,
  type ScreenKey,
} from "./domain/screens";
import { findScreenComponent } from "./screen-registry";
import { facilityTypeOptions, type WebFacility } from "../domain/facility";
import { buildScreenUrl, parseScreenRoute, urlNamesScreen } from "./domain/route";
import { canReadScreen, permissionAreaOf } from "./domain/screen-access";
import { landingScreenKey } from "./domain/landing-screen";
import type { ReleasableScreenKey } from "../../domain/screen-release/screen-release";

type HomePageUser = Omit<AuthUserView, "releasedScreens"> & {
  releasedScreens?: readonly ReleasableScreenKey[];
};

export function HomePage({
  user,
  onLoggedOut,
}: {
  user: HomePageUser;
  onLoggedOut: () => void;
}) {
  const viewUser: AuthUserView = {
    ...user,
    releasedScreens: user.releasedScreens === undefined ? undefined : [...user.releasedScreens],
  };
  const { logout, failure } = useLogout(onLoggedOut);
  const { facilities, error: facilitiesError, addFacility } = useFacilities();
  const initialRoute =
    typeof window === "undefined"
      ? {
          screen: defaultScreenKey,
          facilityId: null,
          periodDays: defaultPeriodDays,
          tenantId: null,
        }
      : parseScreenRoute(window.location.pathname, window.location.search);
  const initialUrlNamesScreen =
    typeof window !== "undefined" && urlNamesScreen(window.location.pathname);
  const [selectedFacilityId, setSelectedFacilityId] = useState(
    initialRoute.facilityId ?? "",
  );
  const [urlScreen, setUrlScreen] = useState<ScreenKey | null>(
    initialUrlNamesScreen ? initialRoute.screen : null,
  );
  const [periodDays, setPeriodDays] = useState<PeriodDays>(
    initialRoute.periodDays,
  );
  const [tenantId, setTenantId] = useState(initialRoute.tenantId);
  const [aiQuestionOpen, setAiQuestionOpen] = useState(true);
  const screenContentRef = useRef<HTMLDivElement>(null);
  const navigate = (route: {
    screen?: ScreenKey;
    facilityId?: string | null;
    periodDays?: PeriodDays;
    tenantId?: string | null;
  }) => {
    const next = buildScreenUrl({
      screen: route.screen ?? (effectiveKey ?? defaultScreenKey),
      facilityId:
        route.facilityId === undefined
          ? selectedFacilityId || null
          : route.facilityId,
      periodDays: route.periodDays ?? periodDays,
      tenantId: route.tenantId === undefined ? tenantId : route.tenantId,
    });
    if (typeof window !== "undefined") window.history.pushState({}, "", next);
  };
  useEffect(() => {
    const onPopState = () => {
      const route = parseScreenRoute(
        window.location.pathname,
        window.location.search,
      );
      setUrlScreen(urlNamesScreen(window.location.pathname) ? route.screen : null);
      setSelectedFacilityId(route.facilityId ?? "");
      setPeriodDays(route.periodDays);
      setTenantId(route.tenantId);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  useEffect(() => {
    if (
      facilities.length > 0 &&
      !facilities.some((facility) => facility.id === selectedFacilityId)
    )
      setSelectedFacilityId(facilities[0].id);
  }, [facilities, selectedFacilityId]);
  const role = user.role;
  const seasonPassPlanVisible = canReadScreen({
    role,
    releasedScreens: user.releasedScreens,
    key: "season-pass-sales-plan",
  });
  const registration = useSalesRegistrationStatus(
    urlScreen === null && seasonPassPlanVisible,
  );
  const effectiveKey = urlScreen ?? landingScreenKey({
    seasonPassPlanVisible,
    registration,
  });
  const panelScreenKey = effectiveKey ?? defaultScreenKey;
  const activeEntry =
    screenEntries.find((entry) => entry.key === panelScreenKey) ??
    screenEntries[0];
  const ActiveScreen = findScreenComponent(activeEntry.folder);
  const aiQuestionAreas = [permissionAreaOf(panelScreenKey) ?? "facility-registration"];
  const aiQuestion = useAiQuestionPanel();
  const { reset: resetAiQuestion } = aiQuestion;
  useEffect(() => {
    resetAiQuestion();
  }, [panelScreenKey, selectedFacilityId, periodDays, tenantId, resetAiQuestion]);
  const visibleScreens = screenEntries.filter((entry) =>
    canReadScreen({ role, releasedScreens: user.releasedScreens, key: entry.key }),
  );
  const onRegistered = (facility: WebFacility) => {
    const existingFacility = facilities.find((item) => item.name === facility.name);
    const selectedFacility = existingFacility ?? facility;
    if (existingFacility === undefined) addFacility(facility);
    setSelectedFacilityId(selectedFacility.id);
    navigate({ facilityId: selectedFacility.id });
  };
  const content = effectiveKey === null ? (
    <p className="rounded-lg border bg-white p-6 text-sm">読み込み中</p>
  ) : !canReadScreen({ role, releasedScreens: user.releasedScreens, key: effectiveKey }) ? (
    <div className="rounded-lg border bg-white p-8 text-center text-sm">
      権限がありません
    </div>
  ) : ActiveScreen ? (
    <ActiveScreen
      facilityId={selectedFacilityId}
      periodDays={periodDays}
      facilities={facilities}
      onRegistered={onRegistered}
      onOpen={(screen) => {
        setUrlScreen(screen);
        navigate({ screen });
      }}
      role={role}
    />
  ) : (
    <p className="rounded-lg border bg-white p-6 text-sm">
      {activeEntry.label} は準備中です。
    </p>
  );
  return (
    <HomeView
      user={viewUser}
      onLogout={logout}
      logoutFailure={failure}
      facilitiesError={facilitiesError}
      salesRegistrationError={registration === "unknown" ? "売上の登録状況を読み込めませんでした" : null}
      screens={visibleScreens}
      activeScreenKey={effectiveKey}
      onSelectScreen={(screen) => {
        setUrlScreen(screen);
        navigate({ screen });
      }}
      facilities={facilities}
      selectedFacilityId={selectedFacilityId}
      onFacilityChange={(facility) => {
        setSelectedFacilityId(facility.id);
        navigate({ facilityId: facility.id });
      }}
      facilityTypes={facilityTypeOptions}
      selectedFacilityTypeId={facilityTypeOptions[0].id}
      onFacilityTypeChange={() => undefined}
      periodDays={periodDays}
      onPeriodChange={(days) => {
        setPeriodDays(days);
        navigate({ periodDays: days });
      }}
      content={<div ref={screenContentRef} className="min-w-0">{content}</div>}
      aiQuestionPanel={
      <AiQuestionPanelView
        areas={aiQuestionAreas}
        open={aiQuestionOpen}
        state={aiQuestion.state}
        onOpen={() => setAiQuestionOpen(true)}
        onClose={() => setAiQuestionOpen(false)}
        onSubmit={(question, areas) =>
          void aiQuestion.submit({
            areas: [...areas],
            question,
                screenTitle: activeEntry.label,
            screenContext:
                sendsScreenContext(panelScreenKey) && screenContentRef.current
                ? readScreenContext(screenContentRef.current)
                : "",
          })
        }
      />
      }
    />
  );
}
