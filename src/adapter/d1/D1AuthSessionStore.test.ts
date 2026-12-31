import { describe, expect, it } from "vitest";
import { D1AuthSessionStore } from "./D1AuthSessionStore";

type ExecutedStatement = {
  sql: string;
  args: unknown[];
  method: "first" | "all" | "run";
};

class FakeD1Statement {
  private args: unknown[] = [];
  constructor(
    private readonly database: FakeD1Database,
    private readonly sql: string,
  ) {}

  bind(...args: unknown[]) {
    this.args = args;
    return this;
  }

  async first<T>(): Promise<T | null> {
    this.database.executed.push({
      sql: this.sql,
      args: this.args,
      method: "first",
    });
    return (this.database.firstResults.shift() ?? null) as T | null;
  }

  async run() {
    this.database.executed.push({
      sql: this.sql,
      args: this.args,
      method: "run",
    });
    return { success: true };
  }

  async all<T>() {
    this.database.executed.push({
      sql: this.sql,
      args: this.args,
      method: "all",
    });
    return { results: [] as T[] };
  }
}

class FakeD1Database {
  readonly executed: ExecutedStatement[] = [];
  readonly firstResults: unknown[] = [];
  prepare(sql: string) {
    return new FakeD1Statement(this, sql);
  }
}

function fakeDatabase(firstResults: unknown[] = []) {
  const database = new FakeD1Database();
  database.firstResults.push(...firstResults);
  return database;
}

describe("D1AuthSessionStore", () => {
  it("looks up a user by login id and maps the row to camelCase fields", async () => {
    const database = fakeDatabase([
      {
        id: "u1",
        login_id: "demo",
        display_name: "デモ",
        password_hash: "hash-1",
        tenant_id: "tenant-1",
        tenant_name: "テナント",
        role_id: "role-1",
        role_name: "担当",
        role_kind: "custom",
        facility_scope: "assigned",
      },
    ]);
    const store = new D1AuthSessionStore(database as unknown as D1Database);
    const user = await store.findUserByLoginId("demo");
    expect(user).toEqual({
      id: "u1",
      loginId: "demo",
      displayName: "デモ",
      passwordHash: "hash-1",
      tenantId: "tenant-1",
      tenantName: "テナント",
      role: {
        id: "role-1",
        name: "担当",
        kind: "custom",
        facilityScope: "assigned",
        permissions: [],
      },
    });
    expect(database.executed[0]).toEqual(
      expect.objectContaining({ args: ["demo"], method: "first" }),
    );
  });

  it("returns null when no user has the login id", async () => {
    const store = new D1AuthSessionStore(
      fakeDatabase([null]) as unknown as D1Database,
    );
    expect(await store.findUserByLoginId("nobody")).toBeNull();
  });

  it("inserts a session row with the bound token hash, user id and timestamps", async () => {
    const database = fakeDatabase();
    const store = new D1AuthSessionStore(database as unknown as D1Database);
    await store.insertSession({
      tokenHash: "token-hash-1",
      userId: "u1",
      createdAtIso: "2026-12-18T06:00:00.000Z",
      expiresAtIso: "2026-12-18T14:00:00.000Z",
    });
    expect(database.executed).toEqual([
      {
        sql: "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
        args: [
          "token-hash-1",
          "u1",
          "2026-12-18T06:00:00.000Z",
          "2026-12-18T14:00:00.000Z",
        ],
        method: "run",
      },
    ]);
  });

  it("finds the session user by unexpired token hash and maps the row to AuthUser", async () => {
    const database = fakeDatabase([
      {
        id: "u1",
        login_id: "demo",
        display_name: "デモ",
        password_hash: "hash-1",
        tenant_id: "tenant-1",
        tenant_name: "テナント",
        role_id: "role-1",
        role_name: "担当",
        role_kind: "custom",
        facility_scope: "assigned",
      },
    ]);
    const store = new D1AuthSessionStore(database as unknown as D1Database);
    const user = await store.findUserBySessionTokenHash(
      "token-hash-1",
      "2026-12-18T07:00:00.000Z",
    );
    expect(user).toEqual({
      id: "u1",
      loginId: "demo",
      displayName: "デモ",
      tenantId: "tenant-1",
      tenantName: "テナント",
      role: {
        id: "role-1",
        name: "担当",
        kind: "custom",
        facilityScope: "assigned",
        permissions: [],
      },
    });
    expect(database.executed[0]).toEqual(
      expect.objectContaining({
        args: ["token-hash-1", "2026-12-18T07:00:00.000Z"],
        method: "first",
      }),
    );
  });

  it("returns null for an expired or unknown session token", async () => {
    const store = new D1AuthSessionStore(
      fakeDatabase([null]) as unknown as D1Database,
    );
    expect(
      await store.findUserBySessionTokenHash(
        "expired-hash",
        "2026-12-18T07:00:00.000Z",
      ),
    ).toBeNull();
  });

  it("deletes the session row by token hash", async () => {
    const database = fakeDatabase();
    const store = new D1AuthSessionStore(database as unknown as D1Database);
    await store.deleteSession("token-hash-1");
    expect(database.executed).toEqual([
      {
        sql: "DELETE FROM sessions WHERE token_hash = ?",
        args: ["token-hash-1"],
        method: "run",
      },
    ]);
  });
});
