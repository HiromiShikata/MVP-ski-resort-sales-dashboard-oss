import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { useUnassignedAccounts } from "./useUnassignedAccounts";

const response = (body: unknown, status = 200) => Response.json(body, { status });
const bodyAt = (fetchMock: ReturnType<typeof vi.fn>, index: number) => JSON.parse(fetchMock.mock.calls[index]?.[1]?.body as string);

describe("useUnassignedAccounts", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("loads unassigned accounts and hides a forbidden response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response({ error: "forbidden" }, 403));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useUnassignedAccounts("tenant-1", () => undefined));
    await waitFor(() => expect(result.current.accounts).toEqual([]));
    expect(result.current.error).toBeNull();
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${APP_BASE_PATH}/api/accounts/unassigned`);
  });

  it("assigns an account, notifies the caller, and reloads the list", async () => {
    const onAssigned = vi.fn();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ accounts: [{ id: "user-1", loginId: "alice", displayName: "Alice" }] }))
      .mockResolvedValueOnce(response({ account: { id: "user-1" } }))
      .mockResolvedValueOnce(response({ accounts: [] }));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useUnassignedAccounts("tenant-1", onAssigned));
    await waitFor(() => expect(result.current.accounts).toHaveLength(1));
    await act(async () => result.current.assign({ userId: "user-1", roleId: "role-1", facilityIds: ["facility-1"] }));
    expect(fetchMock.mock.calls[1]?.[0]).toBe(`${APP_BASE_PATH}/api/accounts/user-1/assignment`);
    expect(bodyAt(fetchMock, 1)).toEqual({ tenantId: "tenant-1", roleId: "role-1", facilityIds: ["facility-1"] });
    expect(onAssigned).toHaveBeenCalledOnce();
    await waitFor(() => expect(result.current.accounts).toEqual([]));
  });

  it.each([
    { name: "server messages", body: { messages: ["ロールが不正です", "施設が不正です"] }, expected: "ロールが不正です、施設が不正です" },
    { name: "server without messages", body: { error: "invalid_request" }, expected: "所属を割り当てられませんでした" },
  ])("maps $name to an assignment error", async ({ body, expected }) => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ accounts: [{ id: "user-1", loginId: "alice", displayName: "Alice" }] }))
      .mockResolvedValueOnce(response(body, 400));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useUnassignedAccounts("tenant-1", () => undefined));
    await waitFor(() => expect(result.current.accounts).toHaveLength(1));
    await act(async () => result.current.assign({ userId: "user-1", roleId: "role-1", facilityIds: [] }));
    expect(result.current.error).toBe(expected);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not call the API without a tenant", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useUnassignedAccounts(null, () => undefined));
    await act(async () => result.current.assign({ userId: "user-1", roleId: "role-1", facilityIds: [] }));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
