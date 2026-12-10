import { describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { ConfirmModal } from "../../src/ui/modals/ConfirmModal";
import { uiButtonSizes, uiIconButtonBorderless } from "../../src/ui/styles/buttonStyles";
import { colourModalSurface, colourShadowModal } from "../../src/ui/styles/colourTokens";
import { uiDividerTop } from "../../src/ui/styles/editableStyles";
import {
  uiCompactPopupBottomInset,
  uiCompactPopupFooterPadding,
  uiCompactPopupTopPadding,
} from "../../src/ui/styles/paddingStyles";
import { uiTextSizeBody, uiTextSizeLarge } from "../../src/ui/styles/textSizeStyles";

function renderModal(props: Partial<Parameters<typeof ConfirmModal>[0]> = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <ConfirmModal
      title="Rotate Code"
      message="Rotate code?"
      confirmLabel="Rotate"
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    />
  );
  return { onConfirm, onCancel };
}

describe("ConfirmModal", () => {
  it("shows the title, a centred sentence, and the confirm and cancel buttons", () => {
    renderModal();

    expect(screen.getByRole("dialog", { name: "Rotate Code" })).toBeInTheDocument();
    expect(screen.getByText("Rotate code?")).toHaveClass("text-center");
    expect(screen.getByRole("button", { name: "Rotate" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("keeps the buttons in a footer strip under a line, apart from the sentence", () => {
    renderModal();

    const confirm = screen.getByRole("button", { name: "Rotate" });
    const footer = confirm.parentElement?.parentElement as HTMLElement;
    expect(footer).toHaveClass(...uiCompactPopupFooterPadding.split(" "));
    expect(footer).not.toContainElement(screen.getByText("Rotate code?"));
    expect(footer.previousElementSibling?.querySelector("div")).toHaveClass(
      ...uiDividerTop.split(" ")
    );
  });

  it("gives the sentence the compact top padding and bottom inset", () => {
    renderModal();

    const body = screen.getByText("Rotate code?").parentElement as HTMLElement;
    expect(body).toHaveClass(...uiCompactPopupBottomInset.split(" "));
    expect(body.parentElement).toHaveClass(...uiCompactPopupTopPadding.split(" "));
  });

  it("writes the sentence at the Large text size", () => {
    renderModal();

    expect(screen.getByText("Rotate code?")).toHaveClass(...uiTextSizeLarge.split(" "));
    expect(screen.getByText("Rotate code?")).not.toHaveClass(...uiTextSizeBody.split(" "));
  });

  it("draws the confirm and cancel buttons at the medium size, which has Large text", () => {
    renderModal();

    for (const name of ["Rotate", "Cancel"]) {
      expect(screen.getByRole("button", { name })).toHaveClass(...uiButtonSizes.md.split(" "));
    }
    expect(uiButtonSizes.md.split(" ")).toEqual(expect.arrayContaining(uiTextSizeLarge.split(" ")));
  });

  it("uses the shared popup surface and borderless close button", () => {
    renderModal();

    expect(screen.getByRole("dialog", { name: "Rotate Code" })).toHaveClass(
      colourModalSurface,
      colourShadowModal,
      "border-0"
    );
    expect(screen.getByRole("button", { name: "Close" })).toHaveClass(
      ...uiIconButtonBorderless.split(" ")
    );
  });

  it("puts the confirm button before the cancel button", () => {
    renderModal();

    const confirm = screen.getByRole("button", { name: "Rotate" });
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(confirm.compareDocumentPosition(cancel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("calls the handlers from the buttons", async () => {
    const user = userEvent.setup();
    const { onConfirm, onCancel } = renderModal();

    await user.click(screen.getByRole("button", { name: "Rotate" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("uses a custom label for the dismiss button", () => {
    renderModal({ cancelLabel: "Keep setting up" });

    expect(screen.getByRole("button", { name: "Keep setting up" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
  });

  it("waits for a slow confirm and blocks Cancel until it finishes", async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    const { onCancel } = renderModal({ onConfirm });

    await user.click(screen.getByRole("button", { name: "Rotate" }));
    expect(screen.getByRole("button", { name: /Rotate/ })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(onCancel).not.toHaveBeenCalled();

    await act(async () => finish());
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
  });

  it("shows the caller's own waiting flag", () => {
    renderModal({ busy: true, loadingLabel: "Rotating" });

    expect(screen.getByRole("button", { name: /Rotating/ })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });

  it("has a close button unless it is not dismissible", () => {
    const { unmount } = render(
      <ConfirmModal
        title="Keep Your Chat?"
        message="Keep it?"
        confirmLabel="Keep"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    unmount();

    render(
      <ConfirmModal
        title="Keep Your Chat?"
        message="Keep it?"
        confirmLabel="Keep"
        dismissible={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  it("shows extra content and keeps the confirm button off while told to", () => {
    renderModal({
      confirmDisabled: true,
      children: <p>Type DELETE to continue</p>,
    });

    expect(screen.getByText("Type DELETE to continue")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rotate" })).toBeDisabled();
  });

  it("shows a single full-width Close button when there is nothing to confirm", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <ConfirmModal title="Cannot Remove Skill" message="It is in use." onCancel={onCancel} />
    );

    const closeButtons = screen.getAllByRole("button", { name: "Close" });
    await user.click(closeButtons[closeButtons.length - 1]);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("runs the extra action above the buttons", async () => {
    const user = userEvent.setup();
    const onExtra = vi.fn();
    renderModal({ extraAction: { label: "Remove and Restore", onClick: onExtra } });

    await user.click(screen.getByRole("button", { name: "Remove and Restore" }));
    expect(onExtra).toHaveBeenCalledTimes(1);
  });

  it("shows the caller's own two answers in place of the default buttons", () => {
    renderModal({
      dismissible: false,
      actions: (
        <div>
          <button type="button">Keep My Chat</button>
          <button type="button">Delete My Chat</button>
        </div>
      ),
    });

    expect(screen.getByRole("button", { name: "Keep My Chat" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
  });
});
