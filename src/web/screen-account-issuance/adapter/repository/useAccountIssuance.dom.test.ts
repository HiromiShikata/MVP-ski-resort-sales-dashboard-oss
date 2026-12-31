
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { useAccountIssuance } from "./useAccountIssuance";

const response = (body: unknown, status = 200) => Response.json(body, { status });
const requestBody = (fetchMock: ReturnType<typeof vi.fn>, index: number) => JSON.parse(fetchMock.mock.calls[index]?.[1]?.body as string);

describe("useAccountIssuance", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("loads accounts, roles, and facilities for a tenant", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ accounts: [] }))
      .mockResolvedValueOnce(response({ roles: [{ id: "role-1", name: "Owner" }] }))
      .mockResolvedValueOnce(response({ facilities: [{ id: "facility-1", name: "North" }] }));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAccountIssuance("tenant-1"));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.accounts).toEqual([]);
    expect(result.current.roles).toEqual([{ id: "role-1", name: "Owner" }]);
    expect(result.current.facilities).toEqual([{ id: "facility-1", name: "North" }]);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      `${APP_BASE_PATH}/api/accounts?tenantId=tenant-1`,
      `${APP_BASE_PATH}/api/roles?tenantId=tenant-1`,
      `${APP_BASE_PATH}/api/facilities?tenantId=tenant-1`,
    ]);
  });

  it("issues an account and stores its initial password", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ accounts: [] }))
      .mockResolvedValueOnce(response({ roles: [] }))
      .mockResolvedValueOnce(response({ facilities: [] }))
      .mockResolvedValueOnce(response({ account: { loginId: "alice" }, initialPassword: "initial-password" }, 201))
      .mockResolvedValueOnce(response({ accounts: [{ loginId: "alice", displayName: "Alice", roleId: "role-1", roleName: "Owner", facilityIds: [], createdAt: "2026-12-26T00:00:00Z" }] }))
      .mockResolvedValueOnce(response({ roles: [] }))
      .mockResolvedValueOnce(response({ facilities: [] }));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAccountIssuance("tenant-1"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await expect(result.current.issue({ loginId: "alice", displayName: "Alice", roleId: "role-1", facilityIds: ["facility-1"] })).resolves.toBe(true);
    });

    expect(fetchMock.mock.calls[3]?.[0]).toBe(`${APP_BASE_PATH}/api/accounts`);
    expect(requestBody(fetchMock, 3)).toEqual({ tenantId: "tenant-1", loginId: "alice", displayName: "Alice", roleId: "role-1", facilityIds: ["facility-1"] });
    await waitFor(() => expect(result.current.accounts).toEqual([{ loginId: "alice", displayName: "Alice", roleId: "role-1", roleName: "Owner", facilityIds: [], createdAt: "2026-12-26T00:00:00Z" }]));
    expect(result.current.issued).toEqual([{ loginId: "alice", initialPassword: "initial-password" }]);
    act(() => result.current.clearIssued());
    expect(result.current.issued).toEqual([]);
  });

  it("keeps every initial password from a three-row CSV import", async () => {
    const accounts: { loginId: string }[] = [];
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/accounts") && init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as { loginId: string };
        accounts.push({ loginId: body.loginId });
        return Promise.resolve(response({ account: { loginId: body.loginId }, initialPassword: `${body.loginId}-password` }, 201));
      }
      if (url.includes("/api/accounts")) return Promise.resolve(response({ accounts }));
      if (url.includes("/api/roles")) return Promise.resolve(response({ roles: [{ id: "role-1", name: "Owner" }] }));
      if (url.includes("/api/facilities")) return Promise.resolve(response({ facilities: [{ id: "facility-1", name: "North" }] }));
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAccountIssuance("tenant-1"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.importCsv([
        "loginId,displayName,roleName,facilityNames",
        "alice,Alice,Owner,North",
        "bob,Bob,Owner,North",
        "carol,Carol,Owner,North",
      ].join("\n"));
    });

    expect(result.current.issued).toEqual([
      { loginId: "alice", initialPassword: "alice-password" },
      { loginId: "bob", initialPassword: "bob-password" },
      { loginId: "carol", initialPassword: "carol-password" },
    ]);
    expect(result.current.accounts.map(({ loginId }) => loginId)).toEqual(["alice", "bob", "carol"]);
    expect(fetchMock.mock.calls.filter(([input, init]) => String(input).endsWith("/api/accounts") && init?.method === "POST")).toHaveLength(3);
    expect(fetchMock.mock.calls.filter(([input, init]) => String(input).includes("/api/accounts") && !init?.method)).toHaveLength(2);
  });

  it("reports each CSV row with its own result message", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/accounts") && init?.method === "POST") return Promise.resolve(response({ account: { loginId: "alice" }, initialPassword: "password" }, 201));
      if (url.includes("/api/accounts")) return Promise.resolve(response({ accounts: [] }));
      if (url.includes("/api/roles")) return Promise.resolve(response({ roles: [{ id: "role-1", name: "Owner" }] }));
      if (url.includes("/api/facilities")) return Promise.resolve(response({ facilities: [{ id: "facility-1", name: "North" }] }));
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAccountIssuance("tenant-1"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.importCsv([
        "loginId,displayName,roleName,facilityNames",
        "alice,Alice,Owner,North",
        "bob,Bob,Unknown,North",
      ].join("\n"));
    });

    expect(result.current.csvResults).toEqual([
      { loginId: "alice", ok: true, message: "登録しました" },
      { loginId: "bob", ok: false, message: expect.stringContaining("ロール") },
    ]);
    expect(result.current.error).toBeNull();
  });

  it("uses server messages for a rejected CSV row", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/accounts") && init?.method === "POST") return Promise.resolve(response({ messages: ["既存のIDです", "別の理由です"] }, 422));
      if (url.includes("/api/accounts")) return Promise.resolve(response({ accounts: [] }));
      if (url.includes("/api/roles")) return Promise.resolve(response({ roles: [{ id: "role-1", name: "Owner" }] }));
      if (url.includes("/api/facilities")) return Promise.resolve(response({ facilities: [{ id: "facility-1", name: "North" }] }));
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAccountIssuance("tenant-1"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.importCsv("loginId,displayName,roleName,facilityNames\nalice,Alice,Owner,North");
    });

    expect(result.current.csvResults).toEqual([{ loginId: "alice", ok: false, message: "既存のIDです、別の理由です" }]);
    expect(result.current.error).toBeNull();
  });

  it("uses the default message when a rejected CSV row has no server messages", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/accounts") && init?.method === "POST") return Promise.resolve(response({}, 422));
      if (url.includes("/api/accounts")) return Promise.resolve(response({ accounts: [] }));
      if (url.includes("/api/roles")) return Promise.resolve(response({ roles: [{ id: "role-1", name: "Owner" }] }));
      if (url.includes("/api/facilities")) return Promise.resolve(response({ facilities: [{ id: "facility-1", name: "North" }] }));
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAccountIssuance("tenant-1"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.importCsv("loginId,displayName,roleName,facilityNames\nalice,Alice,Owner,North");
    });

    expect(result.current.csvResults).toEqual([{ loginId: "alice", ok: false, message: "登録できませんでした" }]);
    expect(result.current.error).toBeNull();
  });

  it("imports rows, resolves names, and records row failures without stopping", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ accounts: [] }))
      .mockResolvedValueOnce(response({ roles: [{ id: "role-1", name: "Owner" }] }))
      .mockResolvedValueOnce(response({ facilities: [{ id: "facility-1", name: "North" }] }))
      .mockResolvedValueOnce(response({ account: { loginId: "alice" }, initialPassword: "password" }, 201))
      .mockResolvedValueOnce(response({ messages: ["登録できません"] }, 422))
      .mockResolvedValueOnce(response({ accounts: [{ loginId: "alice" }] }))
      .mockResolvedValueOnce(response({ roles: [{ id: "role-1", name: "Owner" }] }))
      .mockResolvedValueOnce(response({ facilities: [{ id: "facility-1", name: "North" }] }));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAccountIssuance("tenant-1"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.importCsv([
        "loginId,displayName,roleName,facilityNames",
        "alice,Alice,Owner,North",
        "bob,Bob,Unknown,North",
        "carol,Carol,Owner,North",
      ].join("\n"));
    });

    expect(requestBody(fetchMock, 3)).toEqual({ tenantId: "tenant-1", loginId: "alice", displayName: "Alice", roleId: "role-1", facilityIds: ["facility-1"] });
    expect(fetchMock).toHaveBeenCalledTimes(8);
    expect(result.current.csvResults).toEqual([
      { loginId: "alice", ok: true, message: expect.any(String) },
      { loginId: "bob", ok: false, message: expect.stringContaining("ロール") },
      { loginId: "carol", ok: false, message: expect.stringContaining("登録") },
    ]);
  });

  it.each([
    { name: "network failure", fetchResult: () => Promise.reject(new Error("network")) },
    { name: "server failure", fetchResult: () => Promise.resolve(new Response(null, { status: 503 })) },
  ])("reports $name while loading", async ({ fetchResult }) => {
    vi.stubGlobal("fetch", vi.fn(() => fetchResult()));

    const { result } = renderHook(() => useAccountIssuance(null));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toEqual(expect.stringContaining("読み込めません"));
  });
});
