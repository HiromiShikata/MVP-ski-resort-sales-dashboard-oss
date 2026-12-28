import { describe, expect, it } from "vitest";
import { APP_BASE_PATH, stripAppBasePath } from "./app-path";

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
