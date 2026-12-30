import { useEffect, useState, type ReactNode } from "react";
import { Button } from "../../../components/ui/button";
import { Label } from "../../../components/ui/label";
import type { AuthUserView } from "../../../domain/auth-user";
import type { LogoutFailure } from "../../domain/logout-failure";
import type { PeriodDays, ScreenEntry, ScreenKey } from "../../domain/screens";
import { periodOptions } from "../../domain/screens";

export const SIDEBAR_WIDTH_CLASS = "w-60";

type HomeViewProps = {
  user: AuthUserView;
  onLogout: () => void;
  logoutFailure: LogoutFailure | null;
  facilitiesError?: string | null;
  salesRegistrationError?: string | null;
  screens: readonly ScreenEntry[];
  activeScreenKey: ScreenKey | null;
  onSelectScreen: (key: ScreenKey) => void;
  facilities: readonly { id: string; name: string }[];
  selectedFacilityId: string;
  onFacilityChange: (facility: { id: string; name: string }) => void;
  facilityTypes?: readonly { id: string; name: string }[];
  selectedFacilityTypeId?: string;
  onFacilityTypeChange?: (facilityType: { id: string; name: string }) => void;
  periodDays: PeriodDays;
  onPeriodChange: (days: PeriodDays) => void;
  content: ReactNode;
  aiQuestionPanel?: ReactNode;
};

function Navigation({
  screens,
  activeScreenKey,
  onSelectScreen,
  onClose,
}: Pick<HomeViewProps, "screens" | "activeScreenKey" | "onSelectScreen"> & {
  onClose?: () => void;
}) {
  const groups = [
    {
      label: "分析",
      keys: [
        "facility-comparison",
        "daily-sales-weather",
        "advance-ticket-lead-time",
        "season-pass-sales-plan",
        "ai-sales-forecast",
        "area-visitor-forecast",
        "ad-site-access",
        "hakuba-snow-tourism",
      ],
    },
    {
      label: "入力",
      keys: [
        "sales-registration",
        "advance-ticket-input",
        "ad-site-access-input",
      ],
    },
    {
      label: "管理",
      keys: ["settings"],
    },
  ];
  return (
    <nav aria-label="メニュー" className="p-3">
      {groups.map((group) => (
        <div key={group.label} className="mb-4">
          <p className="px-3 pb-1 text-xs font-semibold text-white/50">
            {group.label}
          </p>
          <ul className="flex flex-col gap-1">
            {screens
              .filter((screen) => group.keys.includes(screen.key))
              .map((screen) => (
                <li key={screen.key}>
                  <button
                    type="button"
                    aria-current={
                      screen.key === activeScreenKey ? "page" : undefined
                    }
                    onClick={() => {
                      onSelectScreen(screen.key);
                      onClose?.();
                    }}
                    className={`w-full rounded-md px-3 py-2 text-left text-sm ${screen.key === activeScreenKey ? "bg-[#2F5E9E] text-white" : "text-white/85 hover:bg-white/10"}`}
                  >
                    {screen.label}
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function HomeView({
  user,
  onLogout,
  logoutFailure,
  facilitiesError = null,
  salesRegistrationError = null,
  screens,
  activeScreenKey,
  onSelectScreen,
  facilities,
  selectedFacilityId,
  onFacilityChange,
  facilityTypes,
  selectedFacilityTypeId,
  onFacilityTypeChange,
  periodDays,
  onPeriodChange,
  content,
  aiQuestionPanel,
}: HomeViewProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isNarrowViewport, setIsNarrowViewport] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const updateViewport = () => setIsNarrowViewport(mediaQuery.matches);
    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);
  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#F6F7F9] text-[#1B2A41]">
      <aside className={`hidden ${SIDEBAR_WIDTH_CLASS} shrink-0 flex-col bg-[#1B2A41] text-white md:flex`}>
        <div className="border-b border-white/15 px-5 py-6">
          <p className="font-serif text-lg font-semibold">
            スキー場売上予測＆分析
          </p>
          <p className="mt-1 text-xs text-white/70">プロトタイプ</p>
        </div>
        <Navigation
          screens={screens}
          activeScreenKey={activeScreenKey}
          onSelectScreen={onSelectScreen}
        />
      </aside>
      {menuOpen && (
        <>
          <button
            type="button"
            aria-label="メニューを閉じる"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-30 bg-black/30 md:hidden"
          />
          <aside className="fixed inset-y-0 left-0 z-40 w-60 bg-[#1B2A41] text-white md:hidden">
            <div className="border-b border-white/15 px-5 py-6">
              <p className="font-serif text-lg font-semibold">
                スキー場売上予測＆分析
              </p>
              <p className="mt-1 text-xs text-white/70">プロトタイプ</p>
            </div>
            <Navigation
              screens={screens}
              activeScreenKey={activeScreenKey}
              onSelectScreen={onSelectScreen}
              onClose={() => setMenuOpen(false)}
            />
          </aside>
        </>
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-w-0 flex-wrap items-center gap-3 border-b border-[#BDBFC3] bg-white px-4 py-4 sm:px-6">
          <button
            type="button"
            aria-label="メニューを開く"
            onClick={() => setMenuOpen(true)}
            className="rounded-md border px-2 py-1 text-lg md:hidden"
          >
            ☰
          </button>
          <h1 className="min-w-[10rem] flex-1 truncate whitespace-nowrap text-base font-semibold sm:text-lg">
            スキー場売上予測＆分析 ダッシュボード（プロトタイプ）
          </h1>
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-3">
            {user.role && (
              <span className="rounded-full bg-[#E9EFF8] px-2 py-1 text-xs text-[#2F5E9E]">
                {user.role.name}
              </span>
            )}
            <span className="text-sm text-[#565960]">{user.displayName}</span>
            <Button
              variant="outline"
              onClick={onLogout}
              className="border-[#2F5E9E] text-[#2F5E9E] hover:bg-[#E9EFF8] hover:text-[#2F5E9E]"
            >
              ログアウト
            </Button>
          </div>
        </header>
        {logoutFailure !== null && (
          <p role="alert" className="px-6 pt-4 text-[#B94A3B]">
            ログアウトできませんでした。時間をおいて再度お試しください。
          </p>
        )}
        {facilitiesError !== null && (
          <p role="alert" className="px-6 pt-4 text-[#B94A3B]">
            {facilitiesError}
          </p>
        )}
        {salesRegistrationError !== null && (
          <p role="alert" className="px-6 pt-4 text-[#B94A3B]">
            {salesRegistrationError}
          </p>
        )}
        <section className="flex flex-wrap gap-4 px-4 pt-6 sm:px-6">
          <div className="flex min-w-0 flex-col gap-1">
            <Label htmlFor="facility-select" className="text-xs text-[#565960]">
              施設
            </Label>
            <select
              id="facility-select"
              value={selectedFacilityId}
              onChange={(event) => {
                if (event.target.value === "facility-registration") {
                  onSelectScreen("facility-registration");
                  return;
                }
                const facility = facilities.find(
                  (item) => item.id === event.target.value,
                );
                if (facility) onFacilityChange(facility);
              }}
              className="h-9 max-w-full rounded-md border border-[#BDBFC3] bg-white px-2 text-sm"
            >
              <option value="">施設を選択</option>
              {facilities.map((facility) => (
                <option key={facility.id} value={facility.id}>
                  {facility.name}
                </option>
              ))}
              <option value="facility-registration">＋ 施設を登録</option>
            </select>
          </div>
          {facilityTypes !== undefined &&
            selectedFacilityTypeId !== undefined &&
            onFacilityTypeChange !== undefined && (
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="facility-type-select"
                  className="text-xs text-[#565960]"
                >
                  施設種別
                </Label>
                <select
                  id="facility-type-select"
                  value={selectedFacilityTypeId}
                  onChange={(event) => {
                    const type = facilityTypes.find(
                      (item) => item.id === event.target.value,
                    );
                    if (type) onFacilityTypeChange(type);
                  }}
                  className="h-9 rounded-md border border-[#BDBFC3] bg-white px-2 text-sm"
                >
                  {facilityTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          <div className="flex flex-col gap-1">
            <Label htmlFor="period-select" className="text-xs text-[#565960]">
              期間
            </Label>
            <select
              id="period-select"
              value={periodDays}
              onChange={(event) =>
                onPeriodChange(Number(event.target.value) as PeriodDays)
              }
              className="h-9 rounded-md border border-[#BDBFC3] bg-white px-2 text-sm"
            >
              {periodOptions.map((days) => (
                <option key={days} value={days}>
                  直近{days}日
                </option>
              ))}
            </select>
          </div>
          {isNarrowViewport && activeScreenKey === "facility-registration" && (
            <Button
              type="button"
              onClick={() => onSelectScreen("sales-registration")}
              className="self-end bg-[#2F5E9E] text-white hover:bg-[#244A7F]"
            >
              売上の登録
            </Button>
          )}
          {isNarrowViewport && activeScreenKey === "sales-registration" && (
            <Button
              type="button"
              onClick={() => onSelectScreen("facility-comparison")}
              className="self-end bg-[#2F5E9E] text-white hover:bg-[#244A7F]"
            >
              施設の比較
            </Button>
          )}
        </section>
        <section className="flex min-w-0 flex-col gap-4 p-4 sm:p-6 md:flex-row md:items-start">
          {aiQuestionPanel}
          <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-4">{content}</div>
        </section>
      </main>
    </div>
  );
}
