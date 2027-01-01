import type { ComponentType } from "react";
import { describe, expect, it } from "vitest";
import { selectSettingsCards } from "./settings-cards";

const First = (() => null) as ComponentType;
const Second = (() => null) as ComponentType;
const modules = {
  first: { settingsCard: { id: "first", title: "First", Component: First } },
  second: { settingsCard: { id: "second", title: "Second", Component: Second } },
};

describe("selectSettingsCards", () => {
  it("returns no cards for prototype builds", () => expect(selectSettingsCards(modules, false)).toEqual([]));
  it("returns cards in module key order for SaaS builds", () => expect(selectSettingsCards(modules, true)).toEqual([modules.first.settingsCard, modules.second.settingsCard]));
});
