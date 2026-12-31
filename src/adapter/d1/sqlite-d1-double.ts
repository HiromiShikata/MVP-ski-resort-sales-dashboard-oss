import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { fileURLToPath } from "node:url";

const { DatabaseSync: OpenDatabaseSync } = createRequire(import.meta.url)("node:sqlite") as {
  DatabaseSync: new (path: string) => DatabaseSync;
};

const migrationsDirectory = join(dirname(fileURLToPath(import.meta.url)), "../../../migrations");

export function readMigrationSql(fileName: string): string {
  return readFileSync(join(migrationsDirectory, fileName), "utf8");
}

class SqliteD1Statement {
  private values: SQLInputValue[] = [];

  constructor(
    private readonly database: DatabaseSync,
    private readonly sql: string,
  ) {}

  bind(...values: SQLInputValue[]) {
    this.values = values;
    return this;
  }

  async first<T>(): Promise<T | null> {
    const row = this.database.prepare(this.sql).get(...this.values);
    return (row ?? null) as T | null;
  }

  async all<T>(): Promise<{ results: T[] }> {
    return { results: this.database.prepare(this.sql).all(...this.values) as T[] };
  }

  async run() {
    const result = this.database.prepare(this.sql).run(...this.values);
    return { success: true, meta: { changes: Number(result.changes) } };
  }
}

/** Test double for the D1 binding: runs SQL against an in-memory SQLite database with foreign keys enforced. */
export class SqliteD1Database {
  constructor(readonly database: DatabaseSync) {}

  prepare(sql: string) {
    return new SqliteD1Statement(this.database, sql);
  }

  async batch(statements: SqliteD1Statement[]) {
    this.database.exec("BEGIN");
    try {
      for (const statement of statements) await statement.run();
      this.database.exec("COMMIT");
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }
    return statements.map(() => ({ success: true }));
  }
}

/** Opens an in-memory SQLite database and applies the given migration files in order. */
export function openMigratedDatabase(migrationFileNames: string[]): { database: DatabaseSync; d1: SqliteD1Database } {
  const database = new OpenDatabaseSync(":memory:");
  database.exec("PRAGMA foreign_keys = ON");
  for (const fileName of migrationFileNames) {
    database.exec(readMigrationSql(fileName));
  }
  return { database, d1: new SqliteD1Database(database) };
}
