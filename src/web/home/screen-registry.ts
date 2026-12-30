import type { ComponentType } from "react";
import type { Role } from "../../domain/auth/permission";

export type ScreenProps = { facilityId: string; periodDays: number; facilities?: import("../domain/facility").WebFacility[]; facilitiesLoaded?: boolean; onRegistered?: (facility: import("../domain/facility").WebFacility) => void; onOpen?: (screen: import("./domain/screens").ScreenKey) => void; onExampleQuestionsChange?: (questions: readonly string[]) => void; role?: Role; registrationGuidanceReleased?: boolean };

const modules = import.meta.glob<{ default: ComponentType<ScreenProps> }>("../screen-*/index.tsx", { eager: true });

export function findScreenComponent(folder: string): ComponentType<ScreenProps> | null {
  const match = Object.entries(modules).find(
    ([path]) => path.includes(`/${folder}/`) && !path.endsWith(".test.tsx") && !path.endsWith(".stories.tsx"),
  );
  return match ? match[1].default : null;
}
