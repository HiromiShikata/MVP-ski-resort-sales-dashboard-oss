import { describe, expect, it } from "vitest";
import { APP_PATH_ID, APP_BASE_PATH, resolveAppBasePath, sessionCookiePath, stripAppBasePath, stripAppBasePathFor } from "./app-path";

describe("stripAppBasePath", () => {
  it.each([
    { pathname: APP_BASE_PATH, expected: { kind: "missing_trailing_slash" } },
    { pathname: `${APP_BASE_PATH}/`, expected: { kind: "matched", path: "/" } },
    { pathname: `${APP_BASE_PATH}/api/auth/session`, expected: { kind: "matched", path: "/api/auth/session" } },
    { pathname: "/", expected: { kind: "outside_app" } },
    { pathname: "/api/auth/session", expected: { kind: "outside_app" } },
    { pathname: `${APP_BASE_PATH}x/`, expected: { kind: "outside_app" } },
  ])("maps $pathname", ({ pathname, expected }) => {
    expect(stripAppBasePath(pathname)).toEqual(expected);
  });
});


describe("SaaS app path helpers", () => {
  it("resolves prototype and SaaS base paths", () => {
    expect(resolveAppBasePath(false)).toBe(APP_BASE_PATH);
    expect(resolveAppBasePath(true)).toBe("");
    expect(APP_BASE_PATH).toBe(`/${APP_PATH_ID}`);
  });

  it.each([
    { pathname: "/api/auth/session", expected: { kind: "matched", path: "/api/auth/session" } },
    { pathname: "/", expected: { kind: "matched", path: "/" } },
  ])("matches $pathname with an empty base", ({ pathname, expected }) => {
    expect(stripAppBasePathFor("", pathname)).toEqual(expected);
  });

  it("scopes cookies to the root for SaaS and the app path for prototype", () => {
    expect(sessionCookiePath("")).toBe("/");
    expect(sessionCookiePath(APP_BASE_PATH)).toBe(APP_BASE_PATH);
  });
});
