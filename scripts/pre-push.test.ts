import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const hookPath = join(repoRoot, ".githooks", "pre-push");
const zeroSha = "0000000000000000000000000000000000000000";

type Fixture = { root: string; repo: string; stubBin: string };

type Case = {
  name: string;
  branch: string;
  refsFor: (fixture: Fixture, branch: string) => string;
  env: Record<string, string>;
  expectedLog: string[];
  expectPass: boolean;
  withoutOriginMain?: boolean;
};

let fixture: Fixture;
let preparedRefs: string[] = [];

const childEnv = (): NodeJS.ProcessEnv =>
  Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")));

const git = (cwd: string, ...args: string[]): string =>
  execFileSync("git", args, { cwd, encoding: "utf8", env: childEnv() }).trim();

const writeStub = (stubBin: string, name: string): void => {
  const path = join(stubBin, name);
  writeFileSync(
    path,
    `#!/bin/sh\necho "${name} $*" >> "$STUB_LOG"\nexit "\${STUB_${name.toUpperCase()}_EXIT:-0}"\n`,
  );
  chmodSync(path, 0o755);
};

const setupFixture = (): Fixture => {
  const root = mkdtempSync(join(tmpdir(), "pre-push-test-"));
  const repo = join(root, "work");
  const stubBin = join(root, "bin");
  git(root, "init", "-q", "--bare", join(root, "origin.git"));
  git(root, "init", "-q", "-b", "main", repo);
  git(repo, "config", "user.name", "HiromiShikata");
  git(repo, "config", "user.email", "shikata.hiromi@gmail.com");
  git(repo, "remote", "add", "origin", join(root, "origin.git"));
  writeFileSync(join(repo, "base.ts"), "export const base = 1;\n");
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", "Add base file");
  git(repo, "push", "-q", "origin", "main");
  mkdirSync(stubBin);
  writeStub(stubBin, "npm");
  writeStub(stubBin, "npx");
  return { root, repo, stubBin };
};

const commitFiles = (repo: string, files: string[], message: string): string => {
  for (const file of files) {
    writeFileSync(join(repo, file), `export const ${file.replace(/\W/g, "_")} = 1;\n`);
  }
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", message);
  return git(repo, "rev-parse", "HEAD");
};

const refLine = (branch: string, localSha: string, remoteSha: string): string =>
  `refs/heads/${branch} ${localSha} refs/heads/${branch} ${remoteSha}\n`;

const readLog = (logPath: string): string[] =>
  existsSync(logPath) ? readFileSync(logPath, "utf8").trim().split("\n") : [];

const cases: Case[] = [
  {
    name: "new branch checks the files changed since the merge base with origin/main",
    branch: "new-branch",
    refsFor: (f, branch) => {
      git(f.repo, "switch", "-q", "-c", branch, "origin/main");
      return refLine(branch, commitFiles(f.repo, ["a.ts", "b.ts"], "Add two files"), zeroSha);
    },
    env: {},
    expectedLog: [
      "npm run lint",
      "npm run typecheck",
      "npx vitest related --run --passWithNoTests a.ts b.ts",
    ],
    expectPass: true,
  },
  {
    name: "existing branch checks only the commits after the remote sha",
    branch: "existing-branch",
    refsFor: (f, branch) => {
      git(f.repo, "switch", "-q", "-c", branch, "origin/main");
      const remoteSha = commitFiles(f.repo, ["c.ts"], "Add first file");
      git(f.repo, "push", "-q", "origin", `HEAD:refs/heads/${branch}`);
      const localSha = commitFiles(f.repo, ["d.ts"], "Add second file");
      return refLine(branch, localSha, remoteSha);
    },
    env: {},
    expectedLog: [
      "npm run lint",
      "npm run typecheck",
      "npx vitest related --run --passWithNoTests d.ts",
    ],
    expectPass: true,
  },
  {
    name: "remote sha that is not an ancestor falls back to the merge base with origin/main",
    branch: "rewritten-branch",
    refsFor: (f, branch) => {
      git(f.repo, "switch", "-q", "-c", `${branch}-other`, "origin/main");
      const remoteSha = commitFiles(f.repo, ["e.ts"], "Add other file");
      git(f.repo, "push", "-q", "origin", `HEAD:refs/heads/${branch}`);
      git(f.repo, "switch", "-q", "-c", branch, "origin/main");
      return refLine(branch, commitFiles(f.repo, ["f.ts"], "Add first file"), remoteSha);
    },
    env: {},
    expectedLog: [
      "npm run lint",
      "npm run typecheck",
      "npx vitest related --run --passWithNoTests f.ts",
    ],
    expectPass: true,
  },
  {
    name: "deletion only checks nothing",
    branch: "deletion-branch",
    refsFor: (f, branch) => {
      git(f.repo, "switch", "-q", "-c", branch, "origin/main");
      const remoteSha = commitFiles(f.repo, ["g.ts"], "Add first file");
      return refLine(branch, zeroSha, remoteSha);
    },
    env: {},
    expectedLog: [],
    expectPass: true,
  },
  {
    name: "failing test run blocks the push",
    branch: "failing-test-branch",
    refsFor: (f, branch) => {
      git(f.repo, "switch", "-q", "-c", branch, "origin/main");
      return refLine(branch, commitFiles(f.repo, ["h.ts"], "Add first file"), zeroSha);
    },
    env: { STUB_NPX_EXIT: "1" },
    expectedLog: [
      "npm run lint",
      "npm run typecheck",
      "npx vitest related --run --passWithNoTests h.ts",
    ],
    expectPass: false,
  },
  {
    name: "failing lint blocks the push before any test runs",
    branch: "failing-lint-branch",
    refsFor: (f, branch) => {
      git(f.repo, "switch", "-q", "-c", branch, "origin/main");
      return refLine(branch, commitFiles(f.repo, ["i.ts"], "Add first file"), zeroSha);
    },
    env: { STUB_NPM_EXIT: "1" },
    expectedLog: ["npm run lint"],
    expectPass: false,
  },
  {
    name: "missing origin/main blocks the push before any check runs",
    branch: "missing-origin-main-branch",
    refsFor: (f, branch) => {
      git(f.repo, "switch", "-q", "-c", branch, "origin/main");
      return refLine(branch, commitFiles(f.repo, ["j.ts"], "Add first file"), zeroSha);
    },
    env: {},
    expectedLog: [],
    expectPass: false,
    withoutOriginMain: true,
  },
];

beforeAll(() => {
  fixture = setupFixture();
  preparedRefs = cases.map((testCase) => testCase.refsFor(fixture, testCase.branch));
}, 60_000);

afterAll(() => {
  if (fixture) {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

describe("pre-push hook", () => {
  cases.forEach((testCase, index) => {
    it(testCase.name, () => {
      const refs = preparedRefs[index];
      const logPath = join(fixture.root, `${testCase.branch}.log`);
      const originMainSha = testCase.withoutOriginMain
        ? git(fixture.repo, "rev-parse", "refs/remotes/origin/main")
        : "";
      if (testCase.withoutOriginMain) {
        git(fixture.repo, "update-ref", "-d", "refs/remotes/origin/main");
      }
      const result = spawnSync(hookPath, [], {
        cwd: fixture.repo,
        input: refs,
        encoding: "utf8",
        env: {
          ...childEnv(),
          PATH: `${fixture.stubBin}:${process.env.PATH ?? ""}`,
          STUB_LOG: logPath,
          ...testCase.env,
        },
      });
      if (testCase.withoutOriginMain) {
        git(fixture.repo, "update-ref", "refs/remotes/origin/main", originMainSha);
      }
      expect(readLog(logPath)).toEqual(testCase.expectedLog);
      expect(result.status === 0, `exit ${result.status}: ${result.stderr}`).toBe(
        testCase.expectPass,
      );
    });
  });
});
