import { beforeEach, describe, expect, it, vi } from "vitest";
import { AI_QUESTION_MODEL, buildAiQuestionMessages } from "../../domain/ai-question/ai-question";
import { WORKERS_AI_DAILY_CALL_LIMIT } from "../../domain/workers-ai/input-budget";
import { handlePostAiQuestion } from "./handler";

type UsageRow = { tenantId: string; day: string; count: number };

class FakeD1Statement {
  private args: unknown[] = [];

  constructor(private readonly database: FakeD1Database, private readonly sql: string) {}

  bind(...args: unknown[]) {
    this.args = args;
    return this;
  }

  async first<T>(): Promise<T | null> {
    if (this.sql.startsWith("SELECT users.id")) return this.database.sessionUser as T;
    if (this.sql.includes("ai_question_usage")) {
      const [first, second, third] = this.args as [string, string | number, number | undefined];
      const tenantId = this.args.length === 2 ? String(this.database.sessionUser.tenant_id ?? "") : first;
      const day = this.args.length === 2 ? first : String(second);
      const limit = this.args.length === 2 ? Number(second) : Number(third);
      const key = `${tenantId}:${day}`;
      const row = this.database.usage.get(key) ?? { tenantId, day, count: 0 } satisfies UsageRow;
      if (row.count >= limit) return null;
      row.count += 1;
      this.database.usage.set(key, row);
      return { count: row.count } as T;
    }
    return null;
  }

  async all<T>(): Promise<{ results: T[] }> {
    return { results: this.database.rolePermissions as T[] };
  }

  async run() {
    return { success: true };
  }
}

class FakeD1Database {
  readonly usage = new Map<string, UsageRow>();
  sessionUser: Record<string, unknown> = { id: "u1", login_id: "demo", display_name: "デモ", role_id: "owner", role_name: "Owner", role_kind: "owner", facility_scope: "all", tenant_id: "tenant-a", tenant_name: "テナントA" };

  prepare(sql: string) { return new FakeD1Statement(this, sql); }

  rolePermissions: Array<{ area: string; operation: "read" | "write" }> = [];
}

function buildEnvironment() {
  const database = new FakeD1Database();
  const run = vi.fn().mockResolvedValue(chatResult("  回答です。  "));
  return { DB: database as unknown as D1Database, ASSETS: {} as Fetcher, AI: { run }, database, run };
}

function request(body: unknown, cookie = "sid=valid") {
  return new Request("https://example.test/api/ai-question", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
  });
}

type AiQuestionResponseBody = { error?: string; messages?: string[]; answer?: string };

function chatResult(content: unknown, finishReason = "stop") {
  return { choices: [{ message: { role: "assistant", content }, finish_reason: finishReason }] };
}

async function readJson(response: Response): Promise<AiQuestionResponseBody> {
  return (await response.json()) as AiQuestionResponseBody;
}

const validBody = { areas: ["sales-registration"], question: "売上はいくらですか", screenTitle: "売上画面", screenContext: "売上: 123万円" };
const nowMs = Date.parse("2026-12-20T12:00:00Z");

describe("handlePostAiQuestion", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("authenticates from D1 session rows before consuming usage", async () => {
    const environment = buildEnvironment();
    const response = await handlePostAiQuestion(request(validBody, ""), environment as never, nowMs);
    expect(response.status).toBe(401);
    expect(await readJson(response)).toEqual({ error: "unauthenticated", messages: ["ログインしてください"] });
    expect(environment.database.usage).toEqual(new Map());
  });

  it("answers a question when the screen context is empty", async () => {
    const environment = buildEnvironment();
    const response = await handlePostAiQuestion(request({ ...validBody, screenContext: "  " }), environment as never, nowMs);
    expect(response.status).toBe(200);
    expect(await readJson(response)).toEqual({ answer: "回答です。" });
    expect(environment.run).toHaveBeenCalledWith(AI_QUESTION_MODEL, {
      messages: buildAiQuestionMessages({ ...validBody, screenContext: "" }),
      reasoning_effort: "low",
      temperature: 0,
      max_tokens: 1000,
    });
  });

  it("returns 403 for a logged-in role with no permissions, without consuming usage or calling AI", async () => {
    const environment = buildEnvironment();
    environment.database.sessionUser = { id: "u2", login_id: "custom", display_name: "カスタム", role_id: null, role_name: null, role_kind: null, facility_scope: null, tenant_id: null, tenant_name: null };
    const response = await handlePostAiQuestion(request(validBody), environment as never, nowMs);
    expect(response.status).toBe(403);
    expect(await readJson(response)).toEqual({ error: "forbidden", messages: ["この操作を行う権限がありません"] });
    expect(environment.database.usage).toEqual(new Map());
    expect(environment.run).not.toHaveBeenCalled();
  });

  it.each([
    { name: "missing areas", body: { ...validBody, areas: undefined } },
    { name: "empty areas", body: { ...validBody, areas: [] } },
    { name: "unknown area", body: { ...validBody, areas: ["not-an-area"] } },
  ])("returns 400 for $name without consuming usage or calling AI", async ({ body }) => {
    const environment = buildEnvironment();
    const response = await handlePostAiQuestion(request(body), environment as never, nowMs);
    expect(response.status).toBe(400);
    expect((await readJson(response)).error).toBe("invalid_request");
    expect(environment.database.usage).toEqual(new Map());
    expect(environment.run).not.toHaveBeenCalled();
  });

  it("requires read permission on every requested area", async () => {
    const environment = buildEnvironment();
    environment.database.sessionUser = { id: "u2", login_id: "custom", display_name: "カスタム", role_id: "role-1", role_name: "Custom", role_kind: "custom", facility_scope: "all", tenant_id: "tenant-a", tenant_name: "テナントA" };
    environment.database.rolePermissions = [{ area: "sales-registration", operation: "read" }];
    const response = await handlePostAiQuestion(request({ ...validBody, areas: ["sales-registration", "daily-sales-weather"] }), environment as never, nowMs);
    expect(response.status).toBe(403);
    expect(await readJson(response)).toEqual({ error: "forbidden", messages: ["この操作を行う権限がありません"] });
    expect(environment.database.usage).toEqual(new Map());
    expect(environment.run).not.toHaveBeenCalled();
  });

  it("allows a role with read permission on every requested area", async () => {
    const environment = buildEnvironment();
    environment.database.sessionUser = { id: "u2", login_id: "custom", display_name: "カスタム", role_id: "role-1", role_name: "Custom", role_kind: "custom", facility_scope: "all", tenant_id: "tenant-a", tenant_name: "テナントA" };
    environment.database.rolePermissions = [{ area: "sales-registration", operation: "read" }, { area: "daily-sales-weather", operation: "read" }];
    const response = await handlePostAiQuestion(request({ ...validBody, areas: ["sales-registration", "daily-sales-weather"] }), environment as never, nowMs);
    expect(response.status).toBe(200);
    expect(await readJson(response)).toEqual({ answer: "回答です。" });
  });

  it("rejects invalid JSON without consuming usage", async () => {
    const environment = buildEnvironment();
    const invalidJson = new Request("https://example.test/api/ai-question", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: "sid=valid" },
      body: "not-json",
    });
    const response = await handlePostAiQuestion(invalidJson, environment as never, nowMs);
    expect(response.status).toBe(400);
    expect((await readJson(response)).error).toBe("invalid_request");
    expect(environment.database.usage).toEqual(new Map());
  });

  it("rejects an invalid question payload without consuming usage", async () => {
    const environment = buildEnvironment();
    const response = await handlePostAiQuestion(
      request({ question: "", screenTitle: "売上画面", screenContext: "売上: 123万円" }),
      environment as never,
      nowMs,
    );
    expect(response.status).toBe(400);
    expect(await readJson(response)).toEqual({ error: "invalid_request", messages: ["質問を入力してください"] });
    expect(environment.database.usage).toEqual(new Map());
  });

  it("refuses a prompt over 12,000 UTF-8 bytes without calling Workers AI", async () => {
    const environment = buildEnvironment();
    const response = await handlePostAiQuestion(request({ ...validBody, screenContext: "あ".repeat(4_000) }), environment as never, nowMs);
    expect(response.status).toBe(400);
    expect(environment.run).not.toHaveBeenCalled();
    expect(environment.database.usage).toEqual(new Map());
  });

  it("allows the daily limit of calls, rejects the next one, and keeps the stored count at the limit", async () => {
    const environment = buildEnvironment();
    const responses = [];
    for (let questionNumber = 1; questionNumber <= WORKERS_AI_DAILY_CALL_LIMIT + 1; questionNumber += 1) {
      responses.push(await handlePostAiQuestion(request(validBody), environment as never, nowMs));
    }
    expect(responses.slice(0, WORKERS_AI_DAILY_CALL_LIMIT).every((response) => response.status === 200)).toBe(true);
    expect(responses[WORKERS_AI_DAILY_CALL_LIMIT].status).toBe(429);
    expect(await readJson(responses[WORKERS_AI_DAILY_CALL_LIMIT])).toEqual({ error: "daily_limit_reached", messages: ["本日の質問回数の上限に達しました。明日またお試しください"] });
    expect(environment.database.usage.get("all-tenants:2026-12-20")).toEqual({ tenantId: "all-tenants", day: "2026-12-20", count: WORKERS_AI_DAILY_CALL_LIMIT });
    expect(environment.run).toHaveBeenCalledTimes(WORKERS_AI_DAILY_CALL_LIMIT);
  });

  it("starts counting again at the next UTC day", async () => {
    const environment = buildEnvironment();
    expect((await handlePostAiQuestion(request(validBody), environment as never, Date.parse("2026-12-20T23:59:59.999Z"))).status).toBe(200);
    expect((await handlePostAiQuestion(request(validBody), environment as never, Date.parse("2026-12-21T00:00:00.000Z"))).status).toBe(200);
    expect(environment.database.usage.get("all-tenants:2026-12-20")).toEqual({ tenantId: "all-tenants", day: "2026-12-20", count: 1 });
    expect(environment.database.usage.get("all-tenants:2026-12-21")).toEqual({ tenantId: "all-tenants", day: "2026-12-21", count: 1 });
  });

  it("shares the daily limit across all tenants on the same UTC day", async () => {
    const environment = buildEnvironment();
    for (let questionNumber = 0; questionNumber < WORKERS_AI_DAILY_CALL_LIMIT; questionNumber += 1) {
      const response = await handlePostAiQuestion(request(validBody), environment as never, nowMs);
      expect(response.status).toBe(200);
    }
    expect((await handlePostAiQuestion(request(validBody), environment as never, nowMs)).status).toBe(429);
    environment.database.sessionUser = { ...environment.database.sessionUser, tenant_id: "tenant-b", tenant_name: "テナントB" };
    expect((await handlePostAiQuestion(request(validBody), environment as never, nowMs)).status).toBe(429);
    expect(environment.database.usage.get("all-tenants:2026-12-20")?.count).toBe(WORKERS_AI_DAILY_CALL_LIMIT);
    expect(environment.database.usage.has("tenant-b:2026-12-20")).toBe(false);
  });

  it("passes the model, token limit, and built messages, then trims the answer", async () => {
    const environment = buildEnvironment();
    const response = await handlePostAiQuestion(request(validBody), environment as never, nowMs);
    expect(environment.run).toHaveBeenCalledWith(AI_QUESTION_MODEL, {
      messages: buildAiQuestionMessages(validBody),
      reasoning_effort: "low",
      temperature: 0,
      max_tokens: 1000,
    });
    expect(response.status).toBe(200);
    expect(await readJson(response)).toEqual({ answer: "回答です。" });
  });

  it.each(["", "   ", "\n\t"])("returns the unavailable answer message for a %j model response", async (responseText) => {
    const environment = buildEnvironment();
    environment.run.mockResolvedValue(chatResult(responseText));

    const response = await handlePostAiQuestion(request(validBody), environment as never, nowMs);

    expect(response.status).toBe(502);
    expect(await readJson(response)).toEqual({ error: "ai_unavailable", messages: ["答えを作れませんでした。画面にある項目について、言い方を変えて質問してください。"] });
    expect(environment.database.usage.get("all-tenants:2026-12-20")).toEqual({ tenantId: "all-tenants", day: "2026-12-20", count: 1 });
    expect(environment.run).toHaveBeenCalledTimes(1);
  });

  it("returns the unavailable answer message when the model stops at the output limit", async () => {
    const environment = buildEnvironment();
    environment.run.mockResolvedValue(chatResult("途中まで", "length"));

    const response = await handlePostAiQuestion(request(validBody), environment as never, nowMs);

    expect(response.status).toBe(502);
    expect((await readJson(response)).messages?.[0]).toContain("答えを作れませんでした");
  });

  it("invokes a Workers AI binding with its binding receiver", async () => {
    const environment = buildEnvironment();
    const binding = {
      marker: "Workers AI binding",
      run(this: { marker: string }, model: typeof AI_QUESTION_MODEL, input: unknown) {
        expect(this.marker).toBe("Workers AI binding");
        expect(model).toBe(AI_QUESTION_MODEL);
        expect(input).toEqual({ messages: buildAiQuestionMessages(validBody), reasoning_effort: "low", temperature: 0, max_tokens: 1000 });
        return Promise.resolve(chatResult("結合された回答"));
      },
    };
    const response = await handlePostAiQuestion(request(validBody), { ...environment, AI: binding } as never, nowMs);
    expect(response.status).toBe(200);
    expect(await readJson(response)).toEqual({ answer: "結合された回答" });
  });

  it.each([
    { name: "throws", result: undefined, throws: true },
    { name: "returns a non-string content", result: chatResult(123), throws: false },
    { name: "returns no choices", result: {}, throws: false },
    { name: "returns the former response shape", result: { response: "回答です。" }, throws: false },
  ])("returns 502 for AI that $name without refunding usage and logs the failure", async ({ result, throws }) => {
    const environment = buildEnvironment();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    if (throws) environment.run.mockRejectedValue(new Error("AI failed"));
    else environment.run.mockResolvedValue(result);
    const response = await handlePostAiQuestion(request(validBody), environment as never, nowMs);
    expect(response.status).toBe(502);
    expect(await readJson(response)).toEqual({ error: "ai_unavailable", messages: ["AI から回答を取得できませんでした"] });
    expect(environment.database.usage.get("all-tenants:2026-12-20")).toEqual({ tenantId: "all-tenants", day: "2026-12-20", count: 1 });
    expect(consoleError).toHaveBeenCalled();
  });
});
