
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { useTenantManagement } from "./useTenantManagement";

const response = (body: unknown, status = 200) => Response.json(body, { status });
const requestBody = (fetchMock: ReturnType<typeof vi.fn>, index: number) => JSON.parse(fetchMock.mock.calls[index]?.[1]?.body as string);

describe("useTenantManagement", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("does not request tenants when disabled", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useTenantManagement(false));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.tenants).toEqual([]);
  });

  it("loads tenants and creates one", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ tenants: [{ id: "tenant-1", name: "Example Operator" }] }))
      .mockResolvedValueOnce(response({ tenant: { id: "tenant-2", name: "新しいテナント" } }, 201));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useTenantManagement(true));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => expect(result.current.create("新しいテナント")).resolves.toBe(true));

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${APP_BASE_PATH}/api/tenants`);
    expect(fetchMock.mock.calls[1]?.[0]).toBe(`${APP_BASE_PATH}/api/tenants`);
    expect(requestBody(fetchMock, 1)).toEqual({ name: "新しいテナント" });
    expect(result.current.tenants).toEqual([{ id: "tenant-1", name: "Example Operator" }]);
  });

  it.each([
    { name: "network failure", fetchResult: () => Promise.reject(new Error("network")) },
    { name: "non-2xx failure", fetchResult: () => Promise.resolve(new Response(null, { status: 503 })) },
  ])("reports $name", async ({ fetchResult }) => {
    vi.stubGlobal("fetch", vi.fn(() => fetchResult()));

    const { result } = renderHook(() => useTenantManagement(true));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toEqual(expect.stringContaining("読み込めません"));
  });
});
