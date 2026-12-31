import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UnassignedAccountsSection } from "./UnassignedAccountsSection";

const props = {
  accounts: [{ id: "user-1", loginId: "alice", displayName: "Alice" }],
  roles: [
    { id: "owner", name: "Owner" },
    { id: "limited", name: "Limited", facilityScope: "assigned" as const },
    { id: "super", name: "SuperAdmin", kind: "super_admin" },
  ],
  facilities: [{ id: "facility-1", name: "North" }, { id: "facility-2", name: "South" }],
  onAssign: vi.fn(),
  error: null,
};

describe("UnassignedAccountsSection", () => {
  it("renders nothing with no unassigned account", () => {
    const { container } = render(<UnassignedAccountsSection {...props} accounts={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("lists accounts, excludes SuperAdmin, selects facilities, and assigns", () => {
    render(<UnassignedAccountsSection {...props} />);
    expect(screen.getByRole("heading", { name: "所属のないアカウント" })).toBeTruthy();
    expect(screen.getByText("alice")).toBeTruthy();
    expect(screen.getByText("Alice")).toBeTruthy();
    expect(screen.getByRole("option", { name: "Owner" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "SuperAdmin" })).toBeNull();
    const assign = screen.getByRole("button", { name: "割り当て" });
    expect((assign as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "limited" } });
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    expect((assign as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(assign);
    expect(props.onAssign).toHaveBeenCalledWith({ userId: "user-1", roleId: "limited", facilityIds: ["facility-2"] });
  });

  it("shows assignment errors as an alert", () => {
    render(<UnassignedAccountsSection {...props} error="割り当てに失敗しました" />);
    expect(screen.getByRole("alert").textContent).toContain("割り当てに失敗しました");
  });
});
