import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { spawn } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const repository = "octo-org/ski-dashboard";
const token = "test-token-that-must-not-be-printed";
const scriptPath = "scripts/verify-deploy-approval-gate.ts";
const temporaryServers: ReturnType<typeof createServer>[] = [];

type EnvironmentResponse = {
  status: number;
  body: object;
};

type ApiHandle = {
  server: ReturnType<typeof createServer>;
  baseUrl: string;
  requests: { method: string | undefined; path: string | undefined; authorization: string | undefined }[];
};

type CliResult = { status: number | null; stdout: string; stderr: string };

type CachedRun = { api: ApiHandle; result: CliResult };

function startApiServer(response: EnvironmentResponse): Promise<ApiHandle> {
  const requests: ApiHandle["requests"] = [];
  const server = createServer((request: IncomingMessage, responseWriter: ServerResponse) => {
    requests.push({ method: request.method, path: request.url, authorization: request.headers.authorization });
    responseWriter.writeHead(response.status, { "content-type": "application/json" });
    responseWriter.end(JSON.stringify(response.body));
  });
  temporaryServers.push(server);
  return new Promise<ApiHandle>((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("Expected a TCP server address");
      resolve({ server, baseUrl: `http://127.0.0.1:${address.port}`, requests });
    });
  });
}

function stopServer(server: ReturnType<typeof createServer>) {
  return new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

function runCli(environment: Record<string, string | undefined>) {
  return new Promise<CliResult>((resolve, reject) => {
    const child = spawn(process.execPath, ["--experimental-strip-types", scriptPath], {
      env: Object.fromEntries(
        Object.entries({ ...process.env, GITHUB_API_URL: undefined, GITHUB_REPOSITORY: undefined, GH_TOKEN: undefined, ...environment }).filter(
          ([, value]) => value !== undefined,
        ),
      ),
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

afterAll(async () => {
  for (const server of temporaryServers.splice(0)) {
    if (server.listening) await stopServer(server);
  }
});

const invalidEnvironmentCases = [
  { name: "missing GITHUB_API_URL", environment: { GITHUB_REPOSITORY: repository, GH_TOKEN: token }, expectedError: "Invalid GITHUB_API_URL" },
  { name: "empty GITHUB_API_URL", environment: { GITHUB_API_URL: "", GITHUB_REPOSITORY: repository, GH_TOKEN: token }, expectedError: "Invalid GITHUB_API_URL" },
  { name: "missing GITHUB_REPOSITORY", environment: { GITHUB_API_URL: "http://127.0.0.1", GH_TOKEN: token }, expectedError: "Invalid GITHUB_REPOSITORY" },
  { name: "empty GITHUB_REPOSITORY", environment: { GITHUB_API_URL: "http://127.0.0.1", GITHUB_REPOSITORY: "", GH_TOKEN: token }, expectedError: "Invalid GITHUB_REPOSITORY" },
  { name: "missing GH_TOKEN", environment: { GITHUB_API_URL: "http://127.0.0.1", GITHUB_REPOSITORY: repository }, expectedError: "Invalid GH_TOKEN" },
  { name: "empty GH_TOKEN", environment: { GITHUB_API_URL: "http://127.0.0.1", GITHUB_REPOSITORY: repository, GH_TOKEN: "" }, expectedError: "Invalid GH_TOKEN" },
];

const reviewerGateCases = [
  { name: "non-200 response", response: { status: 403, body: {} }, expectedError: "Failed to read the production environment: 403" },
  { name: "missing required reviewers", response: { status: 200, body: { deployment_branch_policy: {} } }, expectedError: "Missing approval gate: required reviewers on the production environment" },
  { name: "empty required reviewers", response: { status: 200, body: { protection_rules: [{ type: "required_reviewers", reviewers: [] }], deployment_branch_policy: {} } }, expectedError: "Missing approval gate: required reviewers on the production environment" },
];

const branchPolicyGateCases = [
  { name: "missing deployment branch policy", response: { status: 200, body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer" }] }] } }, expectedError: "Missing approval gate: deployment branch restriction on the production environment" },
  { name: "null deployment branch policy", response: { status: 200, body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer" }] }], deployment_branch_policy: null } }, expectedError: "Missing approval gate: deployment branch restriction on the production environment" },
];

const acceptedGateCases = [
  { name: "one required reviewer and a branch policy", body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer" }] }], deployment_branch_policy: { protected_branches: true, custom_branch_policies: false } } },
  { name: "multiple required reviewers and a branch policy", body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer-one" }, { login: "reviewer-two" }] }], deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } } },
];

describe("verify-deploy-approval-gate", () => {
  // Each nested describe starts at most two child processes in its beforeAll, so each hook stays within its own time limit.
  const describeInvalidEnvironment = (title: string, cases: typeof invalidEnvironmentCases) =>
    describe(title, () => {
      const results = new Map<string, CachedRun>();
      beforeAll(async () => {
        // The script exits before any request, so one server records every request for the cases of this group.
        const api = await startApiServer({ status: 200, body: {} });
        await Promise.all(
          cases.map(async (testCase) => {
            const result = await runCli(testCase.environment);
            results.set(testCase.name, { api, result });
          }),
        );
      });

      it.each(cases)("rejects invalid environment: $name", async ({ name, expectedError }) => {
        const cached = results.get(name);
        if (!cached) throw new Error("Missing cached invalid-environment result");
        const { api, result } = cached;
        expect(result.status).toBe(1);
        expect(result.stderr.trim()).toBe(expectedError);
        expect(api.requests).toHaveLength(0);
        expect(`${result.stdout}${result.stderr}`).not.toContain(token);
      });
    });

  describe("invalid environment", () => {
    for (let index = 0; index < invalidEnvironmentCases.length; index += 2) {
      describeInvalidEnvironment(`group ${index / 2 + 1}`, invalidEnvironmentCases.slice(index, index + 2));
    }
  });

  // Each case gets its own describe, so every beforeAll starts exactly one child process that reads the API.
  const describeIncompleteGate = (title: string, cases: typeof reviewerGateCases) =>
    describe(title, () => {
      const results = new Map<string, CachedRun>();
      beforeAll(async () => {
        await Promise.all(
          cases.map(async (testCase) => {
            const api = await startApiServer(testCase.response);
            const result = await runCli({ GITHUB_API_URL: api.baseUrl, GITHUB_REPOSITORY: repository, GH_TOKEN: token });
            results.set(testCase.name, { api, result });
          }),
        );
      });

      it.each(cases)("rejects when the approval gate is incomplete: $name", async ({ name, expectedError }) => {
        const cached = results.get(name);
        if (!cached) throw new Error("Missing cached incomplete-gate result");
        const { api, result } = cached;
        expect(result.status).toBe(1);
        expect(result.stderr.trim()).toBe(expectedError);
        expect(api.requests).toEqual([{ method: "GET", path: `/repos/${repository}/environments/production`, authorization: `Bearer ${token}` }]);
        expect(`${result.stdout}${result.stderr}`).not.toContain(token);
      });
    });

  for (const testCase of [...reviewerGateCases, ...branchPolicyGateCases]) {
    describeIncompleteGate(`incomplete approval gate: ${testCase.name}`, [testCase]);
  }

  describe("network error", () => {
    const networkRun: { value?: CachedRun } = {};
    beforeAll(async () => {
      const api = await startApiServer({ status: 200, body: {} });
      await stopServer(api.server);
      const result = await runCli({ GITHUB_API_URL: api.baseUrl, GITHUB_REPOSITORY: repository, GH_TOKEN: token });
      networkRun.value = { api, result };
    });

    it("reports a network error without printing the token", async () => {
      const cached = networkRun.value;
      if (!cached) throw new Error("Missing cached network result");
      const { result } = cached;
      expect(result.status).toBe(1);
      expect(result.stderr.trim()).toBe("Failed to read the production environment: network error");
      expect(`${result.stdout}${result.stderr}`).not.toContain(token);
    });
  });

  const describeAcceptedGate = (title: string, cases: typeof acceptedGateCases) =>
    describe(title, () => {
      const results = new Map<string, CachedRun>();
      beforeAll(async () => {
        await Promise.all(
          cases.map(async (testCase) => {
            const api = await startApiServer({ status: 200, body: testCase.body });
            const result = await runCli({ GITHUB_API_URL: api.baseUrl, GITHUB_REPOSITORY: repository, GH_TOKEN: token });
            results.set(testCase.name, { api, result });
          }),
        );
      });

      it.each(cases)("accepts $name", async ({ name }) => {
        const cached = results.get(name);
        if (!cached) throw new Error("Missing cached accepted-gate result");
        const { api, result } = cached;
        expect(result.status).toBe(0);
        expect(result.stderr).toBe("");
        expect(api.requests).toEqual([{ method: "GET", path: `/repos/${repository}/environments/production`, authorization: `Bearer ${token}` }]);
        expect(`${result.stdout}${result.stderr}`).not.toContain(token);
      });
    });

  for (const testCase of acceptedGateCases) {
    describeAcceptedGate(`accepted approval gate: ${testCase.name}`, [testCase]);
  }
});
