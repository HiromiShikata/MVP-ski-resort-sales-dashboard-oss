import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TicketTierSalesRecordForm } from "./TicketTierSalesRecordForm";

describe("TicketTierSalesRecordForm", () => {
  afterEach(cleanup);

  it("shows a rejected submission, keeps typed values, and clears the message after success", async () => {
    const rejected = Promise.reject(new Error("段階は100文字以内で入力してください"));
    rejected.catch(() => undefined);
    const submit = vi.fn()
      .mockReturnValueOnce(rejected)
      .mockResolvedValueOnce(undefined);
    render(<TicketTierSalesRecordForm facilityId="facility-a" ticketType="season_pass" onSubmit={submit} />);
    fireEvent.change(screen.getByLabelText("シーズン"), { target: { value: "2025-26" } });
    fireEvent.change(screen.getByLabelText("段階"), { target: { value: "早割" } });
    fireEvent.change(screen.getByLabelText("販売日"), { target: { value: "2025-10-01" } });
    fireEvent.change(screen.getByLabelText("価格（円）"), { target: { value: "10000" } });
    fireEvent.change(screen.getByLabelText("販売枚数（枚）"), { target: { value: "1" } });

    await act(async () => {
      fireEvent.submit(screen.getByRole("button", { name: "販売記録を追加" }));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("段階は100文字以内で入力してください");
    expect(screen.getByLabelText("段階")).toHaveValue("早割");
    expect(screen.getByLabelText("シーズン")).toHaveValue("2025-26");

    await act(async () => {
      fireEvent.submit(screen.getByRole("button", { name: "販売記録を追加" }));
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(submit).toHaveBeenCalledTimes(2);
  });
});
