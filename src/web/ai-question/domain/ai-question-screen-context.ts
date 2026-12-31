import type { ScreenKey } from "../../home/domain/screens";

export function sendsScreenContext(key: ScreenKey): boolean {
  return key !== "settings" && !key.startsWith("settings/");
}
