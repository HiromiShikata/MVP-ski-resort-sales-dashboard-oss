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

function startApiServer(response: EnvironmentResponse) {
  const requests: { method: string | undefined; path: string | undefined; authorization: string | undefined }[] = [];
  const server = createServer((request: IncomingMessage, responseWriter: ServerResponse) => {
    requests.push({ method: request.method, path: request.url, authorization: request.headers.authorization });
    responseWriter.writeHead(response.status, { "content-type": "application/json" });
    responseWriter.end(JSON.stringify(response.body));
  });
  temporaryServers.push(server);
  return new Promise<{ server: ReturnType<typeof createServer>; baseUrl: string; requests: typeof requests }>((resolve) => {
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
  return new Promise<{ status: number | null; stdout: string; stderr: string }>((resolve, reject) => {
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

describe("verify-deploy-approval-gate", () => {
  const invalidEnvironmentCases = [
    { name: "missing GITHUB_API_URL", environment: { GITHUB_REPOSITORY: repository, GH_TOKEN: token }, expectedError: "Invalid GITHUB_API_URL" },
    { name: "empty GITHUB_API_URL", environment: { GITHUB_API_URL: "", GITHUB_REPOSITORY: repository, GH_TOKEN: token }, expectedError: "Invalid GITHUB_API_URL" },
    { name: "missing GITHUB_REPOSITORY", environment: { GITHUB_API_URL: "http://127.0.0.1", GH_TOKEN: token }, expectedError: "Invalid GITHUB_REPOSITORY" },
    { name: "empty GITHUB_REPOSITORY", environment: { GITHUB_API_URL: "http://127.0.0.1", GITHUB_REPOSITORY: "", GH_TOKEN: token }, expectedError: "Invalid GITHUB_REPOSITORY" },
    { name: "missing GH_TOKEN", environment: { GITHUB_API_URL: "http://127.0.0.1", GITHUB_REPOSITORY: repository }, expectedError: "Invalid GH_TOKEN" },
    { name: "empty GH_TOKEN", environment: { GITHUB_API_URL: "http://127.0.0.1", GITHUB_REPOSITORY: repository, GH_TOKEN: "" }, expectedError: "Invalid GH_TOKEN" },
  ];
  const invalidEnvironmentResults = new Map<string, { api: Awaited<ReturnType<typeof startApiServer>>; result: Awaited<ReturnType<typeof runCli>> }>();
  const incompleteResults = new Map<string, { api: Awaited<ReturnType<typeof startApiServer>>; result: Awaited<ReturnType<typeof runCli>> }>();
  const networkResult = { value: undefined as { api: Awaited<ReturnType<typeof startApiServer>>; result: Awaited<ReturnType<typeof runCli>> } | undefined };
  const acceptedResults = new Map<string, { api: Awaited<ReturnType<typeof startApiServer>>; result: Awaited<ReturnType<typeof runCli>> }>();
  beforeAll(async () => {
    await Promise.all([
      ...invalidEnvironmentCases.map(async (testCase) => {
        const api = await startApiServer({ status: 200, body: {} });
        const result = await runCli(testCase.environment);
        invalidEnvironmentResults.set(testCase.name, { api, result });
      }),
      ...[
        { name: "non-200 response", response: { status: 403, body: {} } },
        { name: "missing required reviewers", response: { status: 200, body: { deployment_branch_policy: {} } } },
        { name: "empty required reviewers", response: { status: 200, body: { protection_rules: [{ type: "required_reviewers", reviewers: [] }], deployment_branch_policy: {} } } },
        { name: "missing deployment branch policy", response: { status: 200, body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer" }] }] } } },
        { name: "null deployment branch policy", response: { status: 200, body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer" }] }], deployment_branch_policy: null } } },
      ].map(async (testCase) => {
        const api = await startApiServer(testCase.response);
        const result = await runCli({ GITHUB_API_URL: api.baseUrl, GITHUB_REPOSITORY: repository, GH_TOKEN: token });
        incompleteResults.set(testCase.name, { api, result });
      }),
      (async () => {
        const api = await startApiServer({ status: 200, body: {} });
        await stopServer(api.server);
        const result = await runCli({ GITHUB_API_URL: api.baseUrl, GITHUB_REPOSITORY: repository, GH_TOKEN: token });
        networkResult.value = { api, result };
      })(),
      ...[
        { name: "one required reviewer and a branch policy", body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer" }] }], deployment_branch_policy: { protected_branches: true, custom_branch_policies: false } } },
        { name: "multiple required reviewers and a branch policy", body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer-one" }, { login: "reviewer-two" }] }], deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } } },
      ].map(async (testCase) => {
        const api = await startApiServer({ status: 200, body: testCase.body });
        const result = await runCli({ GITHUB_API_URL: api.baseUrl, GITHUB_REPOSITORY: repository, GH_TOKEN: token });
        acceptedResults.set(testCase.name, { api, result });
      }),
    ]);
  });

  it.each([
    { name: "missing GITHUB_API_URL", environment: { GITHUB_REPOSITORY: repository, GH_TOKEN: token }, expectedError: "Invalid GITHUB_API_URL" },
    { name: "empty GITHUB_API_URL", environment: { GITHUB_API_URL: "", GITHUB_REPOSITORY: repository, GH_TOKEN: token }, expectedError: "Invalid GITHUB_API_URL" },
    { name: "missing GITHUB_REPOSITORY", environment: { GITHUB_API_URL: "http://127.0.0.1", GH_TOKEN: token }, expectedError: "Invalid GITHUB_REPOSITORY" },
    { name: "empty GITHUB_REPOSITORY", environment: { GITHUB_API_URL: "http://127.0.0.1", GITHUB_REPOSITORY: "", GH_TOKEN: token }, expectedError: "Invalid GITHUB_REPOSITORY" },
    { name: "missing GH_TOKEN", environment: { GITHUB_API_URL: "http://127.0.0.1", GITHUB_REPOSITORY: repository }, expectedError: "Invalid GH_TOKEN" },
    { name: "empty GH_TOKEN", environment: { GITHUB_API_URL: "http://127.0.0.1", GITHUB_REPOSITORY: repository, GH_TOKEN: "" }, expectedError: "Invalid GH_TOKEN" },
  ])("rejects invalid environment: $name", async ({ name, expectedError }) => {
    const cached = invalidEnvironmentResults.get(name);
    if (!cached) throw new Error("Missing cached invalid-environment result");
    const { api, result } = cached;
    expect(result.status).toBe(1);
    expect(result.stderr.trim()).toBe(expectedError);
    expect(api.requests).toHaveLength(0);
    expect(`${result.stdout}${result.stderr}`).not.toContain(token);
  });

  it.each([
    { name: "non-200 response", response: { status: 403, body: {} }, expectedError: "Failed to read the production environment: 403" },
    { name: "missing required reviewers", response: { status: 200, body: { deployment_branch_policy: {} } }, expectedError: "Missing approval gate: required reviewers on the production environment" },
    { name: "empty required reviewers", response: { status: 200, body: { protection_rules: [{ type: "required_reviewers", reviewers: [] }], deployment_branch_policy: {} } }, expectedError: "Missing approval gate: required reviewers on the production environment" },
    { name: "missing deployment branch policy", response: { status: 200, body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer" }] }] } }, expectedError: "Missing approval gate: deployment branch restriction on the production environment" },
    { name: "null deployment branch policy", response: { status: 200, body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer" }] }], deployment_branch_policy: null } }, expectedError: "Missing approval gate: deployment branch restriction on the production environment" },
  ])("rejects when the approval gate is incomplete: $name", async ({ name, expectedError }) => {
    const cached = incompleteResults.get(name);
    if (!cached) throw new Error("Missing cached incomplete-gate result");
    const { api, result } = cached;
    expect(result.status).toBe(1);
    expect(result.stderr.trim()).toBe(expectedError);
    expect(api.requests).toEqual([{ method: "GET", path: `/repos/${repository}/environments/production`, authorization: `Bearer ${token}` }]);
    expect(`${result.stdout}${result.stderr}`).not.toContain(token);
  });

  it("reports a network error without printing the token", async () => {
    const cached = networkResult.value;
    if (!cached) throw new Error("Missing cached network result");
    const { api, result } = cached;
    expect(result.status).toBe(1);
    expect(result.stderr.trim()).toBe("Failed to read the production environment: network error");
    expect(`${result.stdout}${result.stderr}`).not.toContain(token);
  });

  it.each([
    { name: "one required reviewer and a branch policy", body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer" }] }], deployment_branch_policy: { protected_branches: true, custom_branch_policies: false } } },
    { name: "multiple required reviewers and a branch policy", body: { protection_rules: [{ type: "required_reviewers", reviewers: [{ login: "reviewer-one" }, { login: "reviewer-two" }] }], deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } } },
  ])("accepts $name", async ({ name }) => {
    const cached = acceptedResults.get(name);
    if (!cached) throw new Error("Missing cached accepted-gate result");
    const { api, result } = cached;
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(api.requests).toEqual([{ method: "GET", path: `/repos/${repository}/environments/production`, authorization: `Bearer ${token}` }]);
    expect(`${result.stdout}${result.stderr}`).not.toContain(token);
  });
});
