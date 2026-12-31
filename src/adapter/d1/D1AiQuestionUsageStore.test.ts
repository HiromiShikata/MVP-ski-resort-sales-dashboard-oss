import { createRequire } from "node:module";
import type { DatabaseSync, SQLInputValue, StatementSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { D1AiQuestionUsageStore } from "./D1AiQuestionUsageStore";


class SQLiteD1Statement {
  private args: SQLInputValue[] = [];

  constructor(private readonly statement: StatementSync) {}

  bind(...args: SQLInputValue[]) {
    this.args = args;
    return this;
  }

  async first<T>(): Promise<T | null> {
    return (this.statement.get(...this.args) as T | undefined) ?? null;
  }

  async run() {
    this.statement.run(...this.args);
    return { success: true };
  }
}

class SQLiteD1Database {
  constructor(readonly database: DatabaseSync) {}

  prepare(sql: string) {
    return new SQLiteD1Statement(this.database.prepare(sql));
  }
}

const { DatabaseSync: DatabaseSyncClass } = createRequire(import.meta.url)("node:sqlite") as { DatabaseSync: new (path: string) => DatabaseSync };

describe("D1AiQuestionUsageStore", () => {
  it("counts Workers AI calls across all tenants per day up to the limit, then starts over on a new day", async () => {
    const database = new DatabaseSyncClass(":memory:");
    database.exec("CREATE TABLE ai_question_usage(tenant_id TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(tenant_id, day))");
    const store = new D1AiQuestionUsageStore(new SQLiteD1Database(database) as unknown as D1Database);

    expect(await store.tryConsumeDailyCall("2026-12-20", 2)).toBe(true);
    expect(await store.tryConsumeDailyCall("2026-12-20", 2)).toBe(true);
    expect(await store.tryConsumeDailyCall("2026-12-20", 2)).toBe(false);
    expect(database.prepare("SELECT tenant_id, count FROM ai_question_usage WHERE day = ?").get("2026-12-20")).toEqual({ tenant_id: "all-tenants", count: 2 });

    expect(await store.tryConsumeDailyCall("2026-12-21", 2)).toBe(true);
    expect(database.prepare("SELECT COUNT(*) AS rows FROM ai_question_usage WHERE day = ?").get("2026-12-21")).toEqual({ rows: 1 });
  });
});
