import { useEffect, useRef, useState } from "react";
import type { AuthUserView } from "../domain/auth-user";
import { AiQuestionPanelView } from "../ai-question/adapter/presentation/AiQuestionPanelView";
import { readScreenContext } from "../ai-question/adapter/presentation/readScreenContext";
import { sendsScreenContext } from "../ai-question/domain/ai-question-screen-context";
import { useAiQuestionPanel } from "../ai-question/adapter/repository/useAiQuestionPanel";
import { HomeView } from "./adapter/presentation/HomeView";
import { useFacilities } from "./adapter/repository/useFacilities";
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
import { buildScreenUrl, parseScreenRoute } from "./domain/route";
import { isPermitted, type Area } from "../../domain/auth/permission";
import { settingsAreaDefinitions } from "../domain/settings";
import type { SettingsCard } from "../settings-cards";

export function HomePage({
  user,
  onLoggedOut,
  settingsCards,
}: {
  user: AuthUserView;
  onLoggedOut: () => void;
  settingsCards?: readonly SettingsCard[];
}) {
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
  const [selectedFacilityId, setSelectedFacilityId] = useState(
    initialRoute.facilityId ?? "",
  );
  const [activeScreenKey, setActiveScreenKey] = useState<ScreenKey>(
    initialRoute.screen,
  );
  const [periodDays, setPeriodDays] = useState<PeriodDays>(
    initialRoute.periodDays,
  );
  const [tenantId, setTenantId] = useState(initialRoute.tenantId);
  const [aiQuestionOpen, setAiQuestionOpen] = useState(true);
  const screenContentRef = useRef<HTMLDivElement>(null);
  const autoSelectedFacilityRef = useRef(false);
  const navigate = (route: {
    screen?: ScreenKey;
    facilityId?: string | null;
    periodDays?: PeriodDays;
    tenantId?: string | null;
  }) => {
    const next = buildScreenUrl({
      screen: route.screen ?? activeScreenKey,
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
      setActiveScreenKey(route.screen);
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
    ) {
      autoSelectedFacilityRef.current = true;
      setSelectedFacilityId(facilities[0].id);
    }
  }, [facilities, selectedFacilityId]);
  const activeEntry =
    screenEntries.find((entry) => entry.key === activeScreenKey) ??
    screenEntries[0];
  const ActiveScreen = findScreenComponent(activeEntry.folder);
  const permissionAreas: Partial<Record<ScreenKey, Area>> = {
    "facility-comparison": "facility-comparison",
    "daily-sales-weather": "daily-sales-weather",
    "advance-ticket-lead-time": "advance-ticket-lead-time",
    "ai-sales-forecast": "ai-sales-forecast",
    "ad-site-access": "ad-site-access",
    "sales-registration": "sales-registration",
    "advance-ticket-input": "advance-ticket-input",
    "ad-site-access-input": "ad-site-access-input",
    "facility-registration": "facility-registration",
  };
  const permissionArea = (key: ScreenKey): Area | null =>
    permissionAreas[key] ??
    settingsAreaDefinitions.find((definition) => definition.screenKey === key)
      ?.area ??
    null;
  const aiQuestionAreas: Area[] = [permissionArea(activeScreenKey) ?? "facility-registration"];
  const aiQuestion = useAiQuestionPanel();
  const { reset: resetAiQuestion } = aiQuestion;
  useEffect(() => {
    if (autoSelectedFacilityRef.current) {
      autoSelectedFacilityRef.current = false;
      return;
    }
    resetAiQuestion();
  }, [activeScreenKey, selectedFacilityId, periodDays, tenantId, resetAiQuestion]);
  const role = user.role;
  const canRead = (key: ScreenKey) =>
    role !== undefined &&
    (key === "settings"
      ? settingsAreaDefinitions.some(({ area }) =>
          isPermitted(role, area, "read"),
        )
      : permissionArea(key) === null
        ? true
        : isPermitted(
            role,
            permissionArea(key) as Area,
            key.endsWith("input") ||
              key === "sales-registration" ||
              key === "facility-registration"
              ? "write"
              : "read",
          ));
  const visibleScreens = screenEntries.filter((entry) => canRead(entry.key));
  const onRegistered = (facility: WebFacility) => {
    const existingFacility = facilities.find((item) => item.name === facility.name);
    const selectedFacility = existingFacility ?? facility;
    if (existingFacility === undefined) addFacility(facility);
    setSelectedFacilityId(selectedFacility.id);
    navigate({ facilityId: selectedFacility.id });
  };
  const content = !canRead(activeScreenKey) ? (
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
        setActiveScreenKey(screen);
        navigate({ screen });
      }}
      role={role}
      settingsCards={settingsCards}
    />
  ) : (
    <p className="rounded-lg border bg-white p-6 text-sm">
      {activeEntry.label} は準備中です。
    </p>
  );
  return (
    <HomeView
      user={user}
      onLogout={logout}
      logoutFailure={failure}
      facilitiesError={facilitiesError}
      screens={visibleScreens}
      activeScreenKey={activeScreenKey}
      onSelectScreen={(screen) => {
        setActiveScreenKey(screen);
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
      content={<div ref={screenContentRef}>{content}</div>}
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
              sendsScreenContext(activeScreenKey) && screenContentRef.current
                ? readScreenContext(screenContentRef.current)
                : "",
          })
        }
      />
      }
    />
  );
}
