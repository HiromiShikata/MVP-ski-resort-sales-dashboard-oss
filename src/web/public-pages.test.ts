import type { ComponentType } from "react";
import { describe, expect, it } from "vitest";
import { selectPublicPage } from "./public-pages";

const Home = (() => null) as ComponentType;
const modules = { home: { publicPath: "/", default: Home }, other: { publicPath: "/other", default: (() => null) as ComponentType } };

describe("selectPublicPage", () => {
  it("returns null for prototype builds", () => expect(selectPublicPage(modules, "/", false)).toBeNull());
  it("returns the matching default component for SaaS builds", () => expect(selectPublicPage(modules, "/", true)).toBe(Home));
  it("returns null when no public path matches", () => expect(selectPublicPage(modules, "/missing", true)).toBeNull());
});
