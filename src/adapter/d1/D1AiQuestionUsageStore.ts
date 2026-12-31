import type { AiQuestionUsageStore } from "../../domain/ai-question/ai-question";

const allTenantsScope = "all-tenants";

export class D1AiQuestionUsageStore implements AiQuestionUsageStore {
  constructor(private readonly database: D1Database) {}

  async tryConsumeDailyCall(day: string, limit: number): Promise<boolean> {
    const statement = this.database
      .prepare("INSERT INTO ai_question_usage (tenant_id, day, count) VALUES (?1, ?2, 1) ON CONFLICT(tenant_id, day) DO UPDATE SET count = count + 1 WHERE count < ?3 RETURNING count")
      .bind(allTenantsScope, day, limit);
    const row = await statement.first<{ count: number }>();
    return row !== null;
  }
}
