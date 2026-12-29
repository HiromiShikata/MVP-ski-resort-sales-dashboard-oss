import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { D1AuthSessionStore } from "./D1AuthSessionStore";

const { DatabaseSync: OpenDatabaseSync } = createRequire(import.meta.url)(
  "node:sqlite",
) as {
  DatabaseSync: new (path: string) => DatabaseSync;
};

const migrationPaths = [
  "0001_init_auth.sql",
  "0002_create_sales_record.sql",
  "0003_create_facilities.sql",
  "0004_create_advance_ticket_record.sql",
  "0005_create_ad_site_access_record.sql",
  "0006_add_user_role.sql",
  "0007_create_user_facility_assignments.sql",
  "0008_create_ai_explanation_cache.sql",
  "0009_create_role_area_grants.sql",
].map((fileName) =>
  join(
    dirname(fileURLToPath(import.meta.url)),
    "../../../migrations",
    fileName,
  ),
);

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

  async run() {
    this.database.prepare(this.sql).run(...this.values);
    return { success: true };
  }

  async all<T>() {
    return {
      results: this.database.prepare(this.sql).all(...this.values) as T[],
    };
  }
}

class SqliteD1Database {
  constructor(private readonly database: DatabaseSync) {}

  prepare(sql: string) {
    return new SqliteD1Statement(this.database, sql);
  }
}

function seedUser(
  database: DatabaseSync,
  user: {
    id: string;
    loginId: string;
    displayName: string;
    passwordHash: string;
  },
) {
  database
    .prepare(
      "INSERT INTO users (id, login_id, display_name, password_hash, created_at, tenant_id, role_id) VALUES (?, ?, ?, ?, ?, 'tenant-operator', 'role-owner-tenant-operator')",
    )
    .run(
      user.id,
      user.loginId,
      user.displayName,
      user.passwordHash,
      "2026-12-01T00:00:00.000Z",
    );
}

function seedSession(
  database: DatabaseSync,
  session: { tokenHash: string; userId: string; expiresAtIso: string },
) {
  database
    .prepare(
      "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    )
    .run(
      session.tokenHash,
      session.userId,
      "2026-12-18T06:00:00.000Z",
      session.expiresAtIso,
    );
}

describe("D1AuthSessionStore against SQLite with the 0001_init_auth and 0006_add_user_role migrations", () => {
  let database: DatabaseSync;
  let store: D1AuthSessionStore;

  beforeEach(() => {
    database = new OpenDatabaseSync(":memory:");
    database.exec("PRAGMA foreign_keys = ON");
    for (const migrationPath of migrationPaths)
      database.exec(readFileSync(migrationPath, "utf8"));
    store = new D1AuthSessionStore(
      new SqliteD1Database(database) as unknown as D1Database,
    );
  });

  afterEach(() => {
    database.close();
  });

  it("finds a stored user by login id and maps the row to camelCase fields", async () => {
    seedUser(database, {
      id: "u1",
      loginId: "demo",
      displayName: "デモ",
      passwordHash: "hash-1",
    });
    expect(await store.findUserByLoginId("demo")).toEqual({
      id: "u1",
      loginId: "demo",
      displayName: "デモ",
      passwordHash: "hash-1",
      tenantId: "tenant-operator",
      tenantName: "Example Operator",
      role: {
        id: "role-owner-tenant-operator",
        name: "Owner",
        kind: "owner",
        facilityScope: "all",
        permissions: [],
      },
    });
  });

  it("returns null when no user has the login id", async () => {
    seedUser(database, {
      id: "u1",
      loginId: "demo",
      displayName: "デモ",
      passwordHash: "hash-1",
    });
    expect(await store.findUserByLoginId("nobody")).toBeNull();
  });

  it("persists the session row with the token hash, user id and both timestamps", async () => {
    seedUser(database, {
      id: "u1",
      loginId: "demo",
      displayName: "デモ",
      passwordHash: "hash-1",
    });
    await store.insertSession({
      tokenHash: "token-hash-1",
      userId: "u1",
      createdAtIso: "2026-12-18T06:00:00.000Z",
      expiresAtIso: "2026-12-18T14:00:00.000Z",
    });
    expect(
      database
        .prepare(
          "SELECT token_hash, user_id, created_at, expires_at FROM sessions",
        )
        .all(),
    ).toEqual([
      {
        token_hash: "token-hash-1",
        user_id: "u1",
        created_at: "2026-12-18T06:00:00.000Z",
        expires_at: "2026-12-18T14:00:00.000Z",
      },
    ]);
  });

  it("rejects a session row whose user does not exist, as D1 enforces the foreign key", async () => {
    await expect(
      store.insertSession({
        tokenHash: "token-hash-1",
        userId: "missing-user",
        createdAtIso: "2026-12-18T06:00:00.000Z",
        expiresAtIso: "2026-12-18T14:00:00.000Z",
      }),
    ).rejects.toThrow(/FOREIGN KEY/);
    expect(
      database.prepare("SELECT COUNT(*) AS count FROM sessions").get(),
    ).toEqual({ count: 0 });
  });

  it.each([
    {
      name: "unexpired token",
      tokenHash: "token-hash-1",
      nowIso: "2026-12-18T07:00:00.000Z",
      expected: {
        id: "u1",
        loginId: "demo",
        displayName: "デモ",
        tenantId: "tenant-operator",
        tenantName: "Example Operator",
        role: {
          id: "role-owner-tenant-operator",
          name: "Owner",
          kind: "owner",
          facilityScope: "all",
          permissions: [],
        },
      },
    },
    {
      name: "token expiring exactly now",
      tokenHash: "token-hash-1",
      nowIso: "2026-12-18T14:00:00.000Z",
      expected: null,
    },
    {
      name: "expired token",
      tokenHash: "token-hash-1",
      nowIso: "2026-12-18T15:00:00.000Z",
      expected: null,
    },
    {
      name: "unknown token hash",
      tokenHash: "unknown-hash",
      nowIso: "2026-12-18T07:00:00.000Z",
      expected: null,
    },
  ])(
    "finds the session user for $name",
    async ({ tokenHash, nowIso, expected }) => {
      seedUser(database, {
        id: "u1",
        loginId: "demo",
        displayName: "デモ",
        passwordHash: "hash-1",
      });
      seedSession(database, {
        tokenHash: "token-hash-1",
        userId: "u1",
        expiresAtIso: "2026-12-18T14:00:00.000Z",
      });
      expect(await store.findUserBySessionTokenHash(tokenHash, nowIso)).toEqual(
        expected,
      );
    },
  );

  it("deletes only the session row with the given token hash", async () => {
    seedUser(database, {
      id: "u1",
      loginId: "demo",
      displayName: "デモ",
      passwordHash: "hash-1",
    });
    seedSession(database, {
      tokenHash: "token-hash-1",
      userId: "u1",
      expiresAtIso: "2026-12-18T14:00:00.000Z",
    });
    seedSession(database, {
      tokenHash: "token-hash-2",
      userId: "u1",
      expiresAtIso: "2026-12-18T14:00:00.000Z",
    });
    await store.deleteSession("token-hash-1");
    expect(
      database
        .prepare("SELECT token_hash FROM sessions ORDER BY token_hash")
        .all(),
    ).toEqual([{ token_hash: "token-hash-2" }]);
    expect(
      await store.findUserBySessionTokenHash(
        "token-hash-1",
        "2026-12-18T07:00:00.000Z",
      ),
    ).toBeNull();
  });
});
