import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const appPathPlaceholder = "00000000-0000-4000-8000-000000000000";
const databasePlaceholder = "00000000-0000-0000-0000-000000000000";
const superAdminPlaceholder = "__SUPER_ADMIN_LOGIN_ID__";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const loginIdPattern = /^[A-Za-z0-9._-]+$/;

const files = {
  appPath: "src/shared/app-path.ts",
  wrangler: "wrangler.toml",
  migration: "migrations/0003_create_facilities.sql",
} as const;

function invalid(variable: string): never {
  console.error(`Invalid ${variable}`);
  process.exit(1);
}

function readEnvironmentValue(variable: string): string {
  const value = process.env[variable];
  if (!value) invalid(variable);
  return value;
}

function validateInput(): { appPathId: string; databaseId: string; superAdminLoginId: string } {
  if (process.env.DEPLOY_REF !== "refs/heads/main") invalid("DEPLOY_REF");
  if (process.env.DEPLOY_TARGET !== "production") invalid("DEPLOY_TARGET");

  const appPathId = readEnvironmentValue("APP_PATH_ID");
  if (!uuidPattern.test(appPathId) || appPathId === appPathPlaceholder) invalid("APP_PATH_ID");

  const databaseId = readEnvironmentValue("D1_DATABASE_ID");
  if (!uuidPattern.test(databaseId) || databaseId === databasePlaceholder) invalid("D1_DATABASE_ID");

  const superAdminLoginId = readEnvironmentValue("SUPER_ADMIN_LOGIN_ID");
  if (!loginIdPattern.test(superAdminLoginId) || superAdminLoginId === superAdminPlaceholder) invalid("SUPER_ADMIN_LOGIN_ID");

  return { appPathId, databaseId, superAdminLoginId };
}

function prepareProductionDeploy(mode: string | undefined): void {
  if (mode !== "check" && mode !== "apply") invalid("mode");
  const values = validateInput();
  if (mode === "check") return;

  const repositoryRoot = process.cwd();
  const contents = {
    appPath: readFileSync(join(repositoryRoot, files.appPath), "utf8"),
    wrangler: readFileSync(join(repositoryRoot, files.wrangler), "utf8"),
    migration: readFileSync(join(repositoryRoot, files.migration), "utf8"),
  };
  if (!contents.appPath.includes(appPathPlaceholder)) invalid(files.appPath);
  if (!contents.wrangler.includes(databasePlaceholder)) invalid(files.wrangler);
  if (!contents.migration.includes(superAdminPlaceholder)) invalid(files.migration);

  writeFileSync(join(repositoryRoot, files.appPath), contents.appPath.replace(appPathPlaceholder, values.appPathId));
  writeFileSync(join(repositoryRoot, files.wrangler), contents.wrangler.replace(databasePlaceholder, values.databaseId));
  writeFileSync(join(repositoryRoot, files.migration), contents.migration.replace(superAdminPlaceholder, values.superAdminLoginId));
}

prepareProductionDeploy(process.argv[2]);
