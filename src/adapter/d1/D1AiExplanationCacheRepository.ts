export type CachedExplanation = { modelId: string; body: string };

/** One explanation per facility and day. An empty body records that the model was unavailable that day. */
export class D1AiExplanationCacheRepository {
  constructor(private readonly database: D1Database) {}

  async find(facilityId: string, forecastDate: string): Promise<CachedExplanation | null> {
    const row = await this.database
      .prepare("SELECT model_id, body FROM ai_explanation_cache WHERE facility_id = ? AND forecast_date = ?")
      .bind(facilityId, forecastDate)
      .first<{ model_id: string; body: string }>();
    return row ? { modelId: row.model_id, body: row.body } : null;
  }

  async insert(facilityId: string, forecastDate: string, explanation: CachedExplanation, createdAtIso: string): Promise<void> {
    await this.database
      .prepare("INSERT INTO ai_explanation_cache (facility_id, forecast_date, model_id, body, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(facility_id, forecast_date) DO NOTHING")
      .bind(facilityId, forecastDate, explanation.modelId, explanation.body, createdAtIso)
      .run();
  }

  /** Called after a registration that feeds the forecast, so the next read regenerates the explanation. */
  async deleteByFacility(facilityId: string): Promise<void> {
    await this.database.prepare("DELETE FROM ai_explanation_cache WHERE facility_id = ?").bind(facilityId).run();
  }
}
