// tests/integration/QrModal.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { QrModal } from "../../src/ui/modals/QrModal";
import { uiSpaceBelow } from "../../src/ui/styles/marginStyles";
import { uiWidthSmall } from "../../src/ui/styles/widthStyles";

describe("QrModal", () => {
  it("shows a QR code without printing its URL", () => {
    render(<QrModal title="Share App" url="https://example.com" onClose={vi.fn()} />);
    expect(screen.getByText("Share App")).toBeInTheDocument();
    expect(
      within(screen.getByRole("dialog", { name: "Share App" })).getByRole("img")
    ).toBeInTheDocument();
    expect(screen.queryByText("https://example.com")).not.toBeInTheDocument();
  });

  it("is a small pop-up", () => {
    render(<QrModal title="Share App" url="https://example.com" onClose={vi.fn()} />);

    const dialog = screen.getByRole("dialog", { name: "Share App" });
    expect(dialog).toHaveClass(uiWidthSmall);
    expect(dialog.className).not.toContain("max-w-[21rem]");
  });

  it("leaves space below the code box", () => {
    render(<QrModal title="Share App" url="https://example.com" onClose={vi.fn()} />);

    const box = within(screen.getByRole("dialog", { name: "Share App" })).getByRole("img")
      .parentElement as HTMLElement;
    expect(box).toHaveClass(uiSpaceBelow);
  });

  it("calls onClose when the close button is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<QrModal title="Share App" url="https://example.com" onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
