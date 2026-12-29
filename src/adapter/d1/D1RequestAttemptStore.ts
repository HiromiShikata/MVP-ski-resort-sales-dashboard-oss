export class D1RequestAttemptStore {
  constructor(private readonly database: D1Database) {}

  async increment(attemptKey: string, windowStartIso: string): Promise<number> {
    const row = await this.database
      .prepare(
        "INSERT INTO request_attempts (attempt_key, window_start, attempt_count) VALUES (?1, ?2, 1) ON CONFLICT(attempt_key, window_start) DO UPDATE SET attempt_count = attempt_count + 1 RETURNING attempt_count",
      )
      .bind(attemptKey, windowStartIso)
      .first<{ attempt_count: number }>();
    if (row === null) throw new Error("request attempt counter returned no row");
    return row.attempt_count;
  }
}
