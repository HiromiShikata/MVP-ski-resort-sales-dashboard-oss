import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const scriptPath = fileURLToPath(
  new URL("ci-test-scope.sh", import.meta.url),
);

const scopeOf = (changedFiles: string[]): string =>
  execFileSync("sh", [scriptPath], {
    input: changedFiles.map((file) => `${file}\n`).join(""),
    encoding: "utf8",
  }).trim();

describe("ci-test-scope.sh", () => {
  it("runs the whole suite when the vitest config changes", () => {
    expect(scopeOf(["vitest.config.ts"])).toBe("all");
  });

  it("runs the whole suite when the vite config changes", () => {
    expect(scopeOf(["vite.config.ts"])).toBe("all");
  });

  it("runs the whole suite when a vitest or vite config with another extension changes", () => {
    expect(scopeOf(["vitest.workspace.mts"])).toBe("all");
    expect(scopeOf(["vite.config.mjs"])).toBe("all");
  });

  it("runs the whole suite when package.json or package-lock.json changes", () => {
    expect(scopeOf(["package.json"])).toBe("all");
    expect(scopeOf(["package-lock.json"])).toBe("all");
  });

  it("runs the whole suite when a tsconfig file changes", () => {
    expect(scopeOf(["tsconfig.web.json"])).toBe("all");
    expect(scopeOf(["tsconfig.worker.json"])).toBe("all");
    expect(scopeOf(["tsconfig.json"])).toBe("all");
  });

  it("runs only the affected tests when source and test files change", () => {
    expect(scopeOf(["src/worker/api.ts", "src/web/App.test.tsx"])).toBe(
      "affected",
    );
  });

  it("runs only the affected tests when nothing that configures tests changes", () => {
    expect(scopeOf(["README.md"])).toBe("affected");
  });

  it("uses the whole suite when one configuration file is among many changes", () => {
    expect(
      scopeOf(["src/worker/api.ts", "package-lock.json", "README.md"]),
    ).toBe("all");
  });

  it("treats an empty change list as affected", () => {
    expect(scopeOf([])).toBe("affected");
  });
});
