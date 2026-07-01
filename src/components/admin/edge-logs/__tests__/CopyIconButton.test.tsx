import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CopyIconButton } from "../CopyIconButton";

describe("CopyIconButton", () => {
  it("shows the copy icon when not copied and calls onCopy with the value", () => {
    const onCopy = vi.fn();
    render(<CopyIconButton value="hello" copied={false} onCopy={onCopy} />);

    expect(screen.getByTestId("copy-copy-icon")).toBeInTheDocument();
    expect(screen.queryByTestId("copy-check-icon")).toBeNull();

    const btn = screen.getByRole("button", { name: "복사" });
    expect(btn.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(btn);
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(onCopy).toHaveBeenCalledWith("hello");
  });

  it("swaps to the check icon and sets aria-pressed when copied", () => {
    render(
      <CopyIconButton value="v" copied={true} onCopy={() => {}} ariaLabel="엔드포인트 복사" />,
    );

    expect(screen.getByTestId("copy-check-icon")).toBeInTheDocument();
    expect(screen.queryByTestId("copy-copy-icon")).toBeNull();

    const btn = screen.getByRole("button", { name: "엔드포인트 복사" });
    expect(btn.getAttribute("aria-pressed")).toBe("true");
  });

  it("still fires onCopy while showing the check icon (repeated copies)", () => {
    const onCopy = vi.fn();
    render(<CopyIconButton value="42" copied={true} onCopy={onCopy} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onCopy).toHaveBeenCalledWith("42");
  });
});