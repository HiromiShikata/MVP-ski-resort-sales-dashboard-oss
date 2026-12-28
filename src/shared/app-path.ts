export const APP_PATH_ID = "00000000-0000-4000-8000-000000000000";
export const APP_BASE_PATH = `/${APP_PATH_ID}`;

export type StrippedPath = { kind: "matched"; path: string } | { kind: "outside_app" } | { kind: "missing_trailing_slash" };

export function stripAppBasePath(pathname: string): StrippedPath {
  if (pathname === APP_BASE_PATH) return { kind: "missing_trailing_slash" };
  if (pathname.startsWith(`${APP_BASE_PATH}/`)) {
    return { kind: "matched", path: pathname.slice(APP_BASE_PATH.length) };
  }
  return { kind: "outside_app" };
}
