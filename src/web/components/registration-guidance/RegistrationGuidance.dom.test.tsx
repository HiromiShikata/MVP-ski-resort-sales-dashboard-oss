import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RegistrationGuidance } from "./RegistrationGuidance";

describe("RegistrationGuidance", () => {
  afterEach(cleanup);

  it("renders the message and invokes the registration action", () => {
    const onClick = vi.fn();

    render(
      <RegistrationGuidance
        message="施設を登録すると比較できます。"
        action={{ label: "施設の登録", onClick }}
      />,
    );

    expect(screen.getByText("施設を登録すると比較できます。")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "施設の登録" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not render a button when there is no permitted action", () => {
    render(
      <RegistrationGuidance
        message="売上を登録すると推移を表示できます。"
        action={null}
      />,
    );

    expect(screen.getByText("売上を登録すると推移を表示できます。")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
