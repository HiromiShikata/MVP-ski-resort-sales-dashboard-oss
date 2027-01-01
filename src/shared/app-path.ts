export const APP_PATH_ID = "00000000-0000-4000-8000-000000000000";
export const APP_BASE_PATH = typeof __SAAS_BUILD__ !== "undefined" && __SAAS_BUILD__ ? "" : `/${APP_PATH_ID}`;

export function resolveAppBasePath(saas: boolean): string {
  return saas ? "" : APP_BASE_PATH;
}

export function sessionCookiePath(base: string): string {
  return base === "" ? "/" : base;
}

export type StrippedPath = { kind: "matched"; path: string } | { kind: "outside_app" } | { kind: "missing_trailing_slash" };

export function stripAppBasePath(pathname: string): StrippedPath {
  return stripAppBasePathFor(APP_BASE_PATH, pathname);
}

export function stripAppBasePathFor(base: string, pathname: string): StrippedPath {
  if (base === "") return { kind: "matched", path: pathname };
  if (pathname === base) return { kind: "missing_trailing_slash" };
  if (pathname.startsWith(`${base}/`)) return { kind: "matched", path: pathname.slice(base.length) };
  return { kind: "outside_app" };
}
