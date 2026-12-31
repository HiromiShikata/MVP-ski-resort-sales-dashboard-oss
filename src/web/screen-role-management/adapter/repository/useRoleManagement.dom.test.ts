
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { useRoleManagement } from "./useRoleManagement";

const response = (body: unknown, status = 200) => status === 204 ? new Response(null, { status }) : Response.json(body, { status });
const requestBody = (fetchMock: ReturnType<typeof vi.fn>, index: number) => JSON.parse(fetchMock.mock.calls[index]?.[1]?.body as string);
const input = { name: "売上担当", facilityScope: "assigned" as const, permissions: [{ area: "sales-registration" as const, operation: "write" as const }] };

describe("useRoleManagement", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("loads roles and sends tenant-scoped create, update, and remove requests", async () => {
    const role = { id: "role-1", name: "Owner", kind: "owner", facilityScope: "all", permissions: [] };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ roles: [role] }))
      .mockResolvedValueOnce(response({ role: { id: "role-2" } }, 201))
      .mockResolvedValueOnce(response({ roles: [role] }))
      .mockResolvedValueOnce(response({ role: { id: "role-1" } }))
      .mockResolvedValueOnce(response({ roles: [role] }))
      .mockResolvedValueOnce(response(null, 204))
      .mockResolvedValueOnce(response({ roles: [] }));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useRoleManagement("tenant-1"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      expect(await result.current.create(input)).toBe(true);
      expect(await result.current.update("role-1", input)).toBe(true);
      expect(await result.current.remove("role-1")).toBe(true);
    });

    expect(fetchMock.mock.calls.map(([url, options]) => [url, options?.method ?? "GET"])).toEqual([
      [`${APP_BASE_PATH}/api/roles?tenantId=tenant-1`, "GET"],
      [`${APP_BASE_PATH}/api/roles`, "POST"],
      [`${APP_BASE_PATH}/api/roles?tenantId=tenant-1`, "GET"],
      [`${APP_BASE_PATH}/api/roles/role-1`, "PUT"],
      [`${APP_BASE_PATH}/api/roles?tenantId=tenant-1`, "GET"],
      [`${APP_BASE_PATH}/api/roles/role-1`, "DELETE"],
      [`${APP_BASE_PATH}/api/roles?tenantId=tenant-1`, "GET"],
    ]);
    expect(requestBody(fetchMock, 1)).toEqual({ ...input, tenantId: "tenant-1" });
    expect(requestBody(fetchMock, 3)).toEqual({ ...input, tenantId: "tenant-1" });
    expect(result.current.roles).toEqual([]);
  });

  it("reports role_in_use as a Japanese error", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ roles: [] }))
      .mockResolvedValueOnce(response({ code: "role_in_use" }, 409));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useRoleManagement(null));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => expect(result.current.remove("role-1")).resolves.toBe(false));

    expect(result.current.error).toEqual(expect.stringContaining("使用中"));
  });

  it.each([
    { name: "network failure", fetchResult: () => Promise.reject(new Error("network")) },
    { name: "non-2xx failure", fetchResult: () => Promise.resolve(new Response(null, { status: 500 })) },
  ])("reports $name", async ({ fetchResult }) => {
    vi.stubGlobal("fetch", vi.fn(() => fetchResult()));

    const { result } = renderHook(() => useRoleManagement(null));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toEqual(expect.stringContaining("読み込めません"));
  });
});
