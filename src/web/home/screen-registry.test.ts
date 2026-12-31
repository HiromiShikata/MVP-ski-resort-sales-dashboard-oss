import { describe, expect, it } from "vitest";
import { screenEntries } from "./domain/screens";
import { findScreenComponent } from "./screen-registry";

describe("screen registry", () => {
  it("resolves every sidebar screen to a rendered screen component", () => {
    const unresolved = screenEntries.filter((entry) => findScreenComponent(entry.folder) === null).map((entry) => entry.key);
    expect(unresolved).toEqual([]);
  });
});
