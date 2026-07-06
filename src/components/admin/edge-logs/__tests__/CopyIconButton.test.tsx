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

  it("shows a brief preview of the copied value when copied", () => {
    render(<CopyIconButton value="copied-value" copied={true} onCopy={() => {}} />);
    const preview = screen.getByTestId("copy-preview");
    expect(preview).toHaveTextContent("copied-value");
    expect(preview).toHaveAttribute("role", "status");
  });

  it("hides the preview when not copied", () => {
    render(<CopyIconButton value="hidden" copied={false} onCopy={() => {}} />);
    expect(screen.queryByTestId("copy-preview")).toBeNull();
  });

  it("truncates long clipboard values in the preview", () => {
    const longValue = "a".repeat(120);
    render(
      <CopyIconButton value={longValue} copied={true} onCopy={() => {}} previewMaxLength={40} />,
    );
    const preview = screen.getByTestId("copy-preview");
    expect(preview.textContent).toHaveLength(41); // 40 chars + "…"
    expect(preview.textContent).toEndWith("…");
  });

  it("renders with a visible label and icon when label is provided", () => {
    const onCopy = vi.fn();
    render(<CopyIconButton value="v" copied={false} onCopy={onCopy} label="복사" />);

    expect(screen.getByText("복사")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button"));
    expect(onCopy).toHaveBeenCalledWith("v");
  });

  it("shows '복사됨' label and preview when copied with a label", () => {
    render(
      <CopyIconButton value="json preview" copied={true} onCopy={() => {}} label="복사" />,
    );
    expect(screen.getByText("복사됨")).toBeInTheDocument();
    expect(screen.getByTestId("copy-preview")).toHaveTextContent("json preview");
  });

  it("does not fire onCopy when disabled", () => {
    const onCopy = vi.fn();
    render(<CopyIconButton value="v" copied={false} onCopy={onCopy} disabled />);
    fireEvent.click(screen.getByRole("button"));
    expect(onCopy).not.toHaveBeenCalled();
  });
});