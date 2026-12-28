// tests/integration/ModalHeader.test.tsx
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { ModalHeader } from "../../src/ui/modals/ModalHeader";
import { uiIconButtonBorderless } from "../../src/ui/styles/buttonStyles";
import { uiTextSizeModalTitle } from "../../src/ui/styles/textSizeStyles";
import {
  uiPageGutter,
  uiPopupHeaderLineGap,
  uiTitleBarTopPadding,
} from "../../src/ui/styles/paddingStyles";

/** The three parts of the header in order: left side, title, right side. */
function parts() {
  const heading = screen.getByRole("heading", { level: 2 });
  const [left, centre, right] = Array.from(heading.parentElement?.children ?? []);
  return { left, centre, right, bar: heading.parentElement as HTMLElement };
}

describe("ModalHeader", () => {
  it("draws the title between the page toolbar's two sides with the page's side gutter", () => {
    render(<ModalHeader title="Add Item" onClose={vi.fn()} />);

    const { bar, centre } = parts();
    expect(bar).toHaveAttribute("data-title-toolbar");
    expect(bar.parentElement).toHaveClass(uiPageGutter, uiTitleBarTopPadding, uiPopupHeaderLineGap);
    expect(centre).toBe(screen.getByRole("heading", { level: 2, name: "Add Item" }));
    expect(centre).toHaveClass(...uiTextSizeModalTitle.split(" "));
  });

  it("puts a Close button on the right and nothing on the left", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<ModalHeader title="Add Item" onClose={onClose} />);

    const { left, right } = parts();
    expect(left).toBeEmptyDOMElement();
    const close = screen.getByRole("button", { name: "Close" });
    expect(right).toContainElement(close);
    expect(close).toHaveClass(...uiIconButtonBorderless.split(" "));

    await user.click(close);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("puts a lone Back button on the right, where the Close button would be", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<ModalHeader title="Pick One" onBack={onBack} />);

    const { left, right } = parts();
    expect(left).toBeEmptyDOMElement();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    const back = screen.getByRole("button", { name: "Back" });
    expect(right).toContainElement(back);

    await user.click(back);
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("puts Back on the left and Close on the right when both are given", () => {
    render(<ModalHeader title="Chat" onBack={vi.fn()} onClose={vi.fn()} />);

    const { left, right } = parts();
    expect(left).toContainElement(screen.getByRole("button", { name: "Back" }));
    expect(right).toContainElement(screen.getByRole("button", { name: "Close" }));
  });

  it("takes the caller's own button labels", () => {
    render(
      <ModalHeader
        title="Chat"
        onBack={vi.fn()}
        backLabel="Back to messages"
        onClose={vi.fn()}
        closeLabel="Close messages"
      />
    );

    expect(screen.getByRole("button", { name: "Back to messages" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close messages" })).toBeInTheDocument();
  });

  it("shows only the title when nothing can be pressed", () => {
    render(<ModalHeader title="Unable to Load" />);

    const { left, right } = parts();
    expect(left).toBeEmptyDOMElement();
    expect(right).toBeEmptyDOMElement();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("adds the caller's own classes", () => {
    render(<ModalHeader title="Add Item" onClose={vi.fn()} className="shrink-0" />);

    expect(parts().bar.parentElement).toHaveClass("shrink-0");
  });
});
