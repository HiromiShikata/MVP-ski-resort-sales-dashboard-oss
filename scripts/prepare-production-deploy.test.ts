import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";

const appPathPlaceholder = "00000000-0000-4000-8000-000000000000";
const databasePlaceholder = "00000000-0000-0000-0000-000000000000";
const superAdminPlaceholder = "__SUPER_ADMIN_LOGIN_ID__";
const deployRef = "refs/heads/main";
const temporaryDirectories: string[] = [];

const fixtureContents = {
  appPath: `export const APP_PATH_ID = "${appPathPlaceholder}";\n`,
  wrangler: `name = "fixture"\n\n[[d1_databases]]\nbinding = "DB"\ndatabase_name = "fixture"\ndatabase_id = "${databasePlaceholder}"\n`,
  migration: `CREATE TABLE users (login_id TEXT, tenant_id TEXT, role_id TEXT);\nUPDATE users SET tenant_id = 'tenant-umino', role_id = 'role-super-admin' WHERE login_id = '${superAdminPlaceholder}';\n`,
};

function createFixture(overrides: Partial<typeof fixtureContents> = {}) {
  const directory = mkdtempSync(join(tmpdir(), "prepare-production-deploy-test-"));
  temporaryDirectories.push(directory);
  const contents = { ...fixtureContents, ...overrides };
  const appPath = join(directory, "src/shared/app-path.ts");
  const migration = join(directory, "migrations/0003_create_facilities.sql");
  mkdirSync(join(directory, "src/shared"), { recursive: true });
  mkdirSync(join(directory, "migrations"), { recursive: true });
  writeFileSync(appPath, contents.appPath);
  writeFileSync(join(directory, "wrangler.toml"), contents.wrangler);
  writeFileSync(migration, contents.migration);
  return { directory, paths: { appPath, wrangler: join(directory, "wrangler.toml"), migration } };
}

function runPrepareProductionDeploy(mode: string, directory: string, values: Record<string, string | undefined>) {
  const defaultValues = { DEPLOY_REF: deployRef, ...values };
  const result = spawnSync(process.execPath, ["--experimental-strip-types", join(process.cwd(), "scripts/prepare-production-deploy.ts"), mode], {
    cwd: directory,
    env: Object.fromEntries(Object.entries({ ...process.env, DEPLOY_TARGET: undefined, DEPLOY_REF: undefined, APP_PATH_ID: undefined, D1_DATABASE_ID: undefined, SUPER_ADMIN_LOGIN_ID: undefined, ...defaultValues }).filter(([, value]) => value !== undefined)),
    encoding: "utf8",
  });
  return { ...result, output: `${result.stdout ?? ""}${result.stderr ?? ""}` };
}

function runWranglerDryRun(configurationPath: string, outputDirectory: string) {
  const result = spawnSync(process.execPath, ["node_modules/wrangler/bin/wrangler.js", "deploy", "--dry-run", "--config", configurationPath, "--outdir", outputDirectory], {
    cwd: process.cwd(),
    env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    encoding: "utf8",
  });
  return { ...result, output: `${result.stdout ?? ""}${result.stderr ?? ""}` };
}

function readFixture(paths: ReturnType<typeof createFixture>["paths"]) {
  return Object.fromEntries(Object.entries(paths).map(([name, path]) => [name, readFileSync(path, "utf8")]));
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

describe("prepare-production-deploy", () => {
  it.each([
    { name: "main branch", ref: deployRef, expectedStatus: 0 },
    { name: "other branch", ref: "refs/heads/feature/deploy", expectedStatus: 1 },
    { name: "tag", ref: "refs/tags/v1.0.0", expectedStatus: 1 },
    { name: "missing ref", ref: undefined, expectedStatus: 1 },
  ])("requires DEPLOY_REF for check mode: $name", ({ ref, expectedStatus }) => {
    const fixture = createFixture();
    const before = readFixture(fixture.paths);
    const result = runPrepareProductionDeploy("check", fixture.directory, {
      DEPLOY_TARGET: "production",
      DEPLOY_REF: ref,
      APP_PATH_ID: "11111111-1111-4111-8111-111111111111",
      D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222",
      SUPER_ADMIN_LOGIN_ID: "demo-super-admin",
    });
    expect(result.status).toBe(expectedStatus);
    if (expectedStatus !== 0) expect(result.output).toContain("DEPLOY_REF");
    expect(readFixture(fixture.paths)).toEqual(before);
  });

  it.each([
    { name: "main branch", ref: deployRef, expectedStatus: 0 },
    { name: "other branch", ref: "refs/heads/feature/deploy", expectedStatus: 1 },
    { name: "tag", ref: "refs/tags/v1.0.0", expectedStatus: 1 },
    { name: "missing ref", ref: undefined, expectedStatus: 1 },
  ])("requires DEPLOY_REF for apply mode: $name", ({ ref, expectedStatus }) => {
    const fixture = createFixture();
    const before = readFixture(fixture.paths);
    const result = runPrepareProductionDeploy("apply", fixture.directory, {
      DEPLOY_TARGET: "production",
      DEPLOY_REF: ref,
      APP_PATH_ID: "11111111-1111-4111-8111-111111111111",
      D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222",
      SUPER_ADMIN_LOGIN_ID: "demo-super-admin",
    });
    expect(result.status).toBe(expectedStatus);
    if (expectedStatus !== 0) expect(result.output).toContain("DEPLOY_REF");
    if (expectedStatus !== 0) expect(readFixture(fixture.paths)).toEqual(before);
  });

  it.each([
    { name: "no input", values: {}, variable: "DEPLOY_TARGET" },
    { name: "empty DEPLOY_TARGET", values: { DEPLOY_TARGET: "" }, variable: "DEPLOY_TARGET" },
    { name: "missing APP_PATH_ID", values: { DEPLOY_TARGET: "production", D1_DATABASE_ID: "11111111-1111-4111-8111-111111111111", SUPER_ADMIN_LOGIN_ID: "demo-super-admin" }, variable: "APP_PATH_ID" },
    { name: "empty APP_PATH_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: "", D1_DATABASE_ID: "11111111-1111-4111-8111-111111111111", SUPER_ADMIN_LOGIN_ID: "demo-super-admin" }, variable: "APP_PATH_ID" },
    { name: "malformed APP_PATH_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: "not-a-uuid", D1_DATABASE_ID: "11111111-1111-4111-8111-111111111111", SUPER_ADMIN_LOGIN_ID: "demo-super-admin" }, variable: "APP_PATH_ID" },
    { name: "placeholder APP_PATH_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: appPathPlaceholder, D1_DATABASE_ID: "11111111-1111-4111-8111-111111111111", SUPER_ADMIN_LOGIN_ID: "demo-super-admin" }, variable: "APP_PATH_ID" },
    { name: "missing D1_DATABASE_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: "11111111-1111-4111-8111-111111111111", SUPER_ADMIN_LOGIN_ID: "demo-super-admin" }, variable: "D1_DATABASE_ID" },
    { name: "empty D1_DATABASE_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: "11111111-1111-4111-8111-111111111111", D1_DATABASE_ID: "", SUPER_ADMIN_LOGIN_ID: "demo-super-admin" }, variable: "D1_DATABASE_ID" },
    { name: "malformed D1_DATABASE_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: "11111111-1111-4111-8111-111111111111", D1_DATABASE_ID: "not-a-uuid", SUPER_ADMIN_LOGIN_ID: "demo-super-admin" }, variable: "D1_DATABASE_ID" },
    { name: "placeholder D1_DATABASE_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: "11111111-1111-4111-8111-111111111111", D1_DATABASE_ID: databasePlaceholder, SUPER_ADMIN_LOGIN_ID: "demo-super-admin" }, variable: "D1_DATABASE_ID" },
    { name: "missing SUPER_ADMIN_LOGIN_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: "11111111-1111-4111-8111-111111111111", D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222" }, variable: "SUPER_ADMIN_LOGIN_ID" },
    { name: "empty SUPER_ADMIN_LOGIN_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: "11111111-1111-4111-8111-111111111111", D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222", SUPER_ADMIN_LOGIN_ID: "" }, variable: "SUPER_ADMIN_LOGIN_ID" },
    { name: "malformed SUPER_ADMIN_LOGIN_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: "11111111-1111-4111-8111-111111111111", D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222", SUPER_ADMIN_LOGIN_ID: "not valid" }, variable: "SUPER_ADMIN_LOGIN_ID" },
    { name: "placeholder SUPER_ADMIN_LOGIN_ID", values: { DEPLOY_TARGET: "production", APP_PATH_ID: "11111111-1111-4111-8111-111111111111", D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222", SUPER_ADMIN_LOGIN_ID: superAdminPlaceholder }, variable: "SUPER_ADMIN_LOGIN_ID" },
    { name: "capitalized target", values: { DEPLOY_TARGET: "Production", APP_PATH_ID: "11111111-1111-4111-8111-111111111111", D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222", SUPER_ADMIN_LOGIN_ID: "demo-super-admin" }, variable: "DEPLOY_TARGET" },
    { name: "staging target", values: { DEPLOY_TARGET: "staging", APP_PATH_ID: "11111111-1111-4111-8111-111111111111", D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222", SUPER_ADMIN_LOGIN_ID: "demo-super-admin" }, variable: "DEPLOY_TARGET" },
  ])("rejects $name without changing files", ({ values, variable }) => {
    const fixture = createFixture();
    const before = readFixture(fixture.paths);
    const result = runPrepareProductionDeploy("check", fixture.directory, values);
    expect(result.status).not.toBe(0);
    expect(result.output).toContain(variable);
    expect(readFixture(fixture.paths)).toEqual(before);
  });

  it("rejects apply when a target placeholder is missing without changing any file", () => {
    const fixture = createFixture({ migration: fixtureContents.migration.replace(superAdminPlaceholder, "already-substituted") });
    const before = readFixture(fixture.paths);
    const result = runPrepareProductionDeploy("apply", fixture.directory, {
      DEPLOY_TARGET: "production",
      APP_PATH_ID: "11111111-1111-4111-8111-111111111111",
      D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222",
      SUPER_ADMIN_LOGIN_ID: "demo-super-admin",
    });
    expect(result.status).not.toBe(0);
    expect(readFixture(fixture.paths)).toEqual(before);
  });

  it("checks valid input without writing", () => {
    const fixture = createFixture();
    const before = readFixture(fixture.paths);
    const result = runPrepareProductionDeploy("check", fixture.directory, {
      DEPLOY_TARGET: "production",
      APP_PATH_ID: "11111111-1111-4111-8111-111111111111",
      D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222",
      SUPER_ADMIN_LOGIN_ID: "demo-super-admin",
    });
    expect(result.status).toBe(0);
    expect(readFixture(fixture.paths)).toEqual(before);
  });

  it("applies valid input to exactly the three target files", () => {
    const fixture = createFixture();
    const unrelatedPath = join(fixture.directory, "unrelated.txt");
    writeFileSync(unrelatedPath, "unchanged\n");
    const result = runPrepareProductionDeploy("apply", fixture.directory, {
      DEPLOY_TARGET: "production",
      APP_PATH_ID: "11111111-1111-4111-8111-111111111111",
      D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222",
      SUPER_ADMIN_LOGIN_ID: "demo-super-admin",
    });
    expect(result.status).toBe(0);
    expect(readFileSync(fixture.paths.appPath, "utf8")).toContain('APP_PATH_ID = "11111111-1111-4111-8111-111111111111"');
    expect(readFileSync(fixture.paths.wrangler, "utf8")).toContain('database_id = "22222222-2222-4222-8222-222222222222"');
    expect(readFileSync(fixture.paths.migration, "utf8")).toContain("WHERE login_id = 'demo-super-admin';");
    expect(readFileSync(unrelatedPath, "utf8")).toBe("unchanged\n");
  });

  it("prepares a production configuration with both released screens", () => {
    const fixture = createFixture({
      wrangler: readFileSync(join(process.cwd(), "wrangler.toml"), "utf8"),
    });
    const outputDirectory = join(fixture.directory, "dist");
    mkdirSync(outputDirectory);
    const mainPath = join(fixture.directory, "worker.ts");
    writeFileSync(mainPath, "export default { fetch() { return new Response('ok'); } };\n");
    const configuration = readFileSync(fixture.paths.wrangler, "utf8")
      .replace('main = "src/worker/index.ts"', `main = "${mainPath}"`)
      .replace('directory = "./dist"', `directory = "${outputDirectory}"`);
    writeFileSync(fixture.paths.wrangler, configuration);

    const result = runPrepareProductionDeploy("apply", fixture.directory, {
      DEPLOY_TARGET: "production",
      APP_PATH_ID: "11111111-1111-4111-8111-111111111111",
      D1_DATABASE_ID: "22222222-2222-4222-8222-222222222222",
      SUPER_ADMIN_LOGIN_ID: "demo-super-admin",
    });
    expect(result.status).toBe(0);

    const dryRun = runWranglerDryRun(fixture.paths.wrangler, join(fixture.directory, "out"));
    expect(dryRun.status).toBe(0);
    expect(dryRun.output).toContain('env.SEASON_PASS_SALES_PLAN_RELEASED ("true")');
    expect(dryRun.output).toContain('env.AREA_VISITOR_FORECAST_RELEASED ("true")');
    expect(dryRun.output).toContain('env.REGISTRATION_GUIDANCE_RELEASED ("true")');
  }, 30000);

  it("rejects an unknown mode without changing files", () => {
    const fixture = createFixture();
    const before = readFixture(fixture.paths);
    const result = runPrepareProductionDeploy("unknown", fixture.directory, { DEPLOY_TARGET: "production" });
    expect(result.status).not.toBe(0);
    expect(result.output).toContain("mode");
    expect(readFixture(fixture.paths)).toEqual(before);
  });
});
