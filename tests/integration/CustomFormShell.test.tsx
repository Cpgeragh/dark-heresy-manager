// tests/integration/CustomFormShell.test.tsx
import { describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { FormField } from "../../src/components/FormField";
import { CustomFormShell } from "../../src/ui/forms/CustomFormShell";
import { uiStackBody } from "../../src/ui/styles/editableStyles";
import {
  uiCompactPopupBottomInset,
  uiCompactPopupFooterPadding,
  uiCompactPopupTopPadding,
} from "../../src/ui/styles/paddingStyles";

function renderShell(canSubmit: boolean, saving = false) {
  const onSubmit = vi.fn();
  const onClose = vi.fn();
  render(
    <CustomFormShell
      title="Short Form"
      canSubmit={canSubmit}
      submitLabel="Save"
      saving={saving}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <FormField label="Display Name" value="Ada" onChange={() => undefined} autoFocus />
    </CustomFormShell>
  );
  return { onSubmit, onClose };
}

describe("CustomFormShell", () => {
  it("works for a short form that keeps no scroll place", async () => {
    const user = userEvent.setup();
    const { onSubmit, onClose } = renderShell(true);
    const dialog = within(screen.getByRole("dialog", { name: "Short Form" }));

    await user.type(dialog.getByRole("textbox", { name: "Display Name" }), "{Enter}");
    expect(onSubmit).toHaveBeenCalledOnce();

    await user.click(dialog.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("keeps extra room under the form to balance the line under its header", () => {
    renderShell(true);

    const form = screen.getByRole("textbox", { name: "Display Name" }).closest("form");
    expect(form).toHaveClass(uiCompactPopupBottomInset);
  });

  it("gives the form body its own smaller top padding, so a form starts closer to the header line", () => {
    renderShell(true);

    const form = screen.getByRole("textbox", { name: "Display Name" }).closest("form");
    expect(form?.parentElement).toHaveClass(uiCompactPopupTopPadding);
  });

  it("gives the footer the compact room above and below its buttons", () => {
    renderShell(true);

    const footer = screen.getByRole("button", { name: "Save" }).parentElement?.parentElement
      ?.parentElement as HTMLElement;
    expect(footer).toHaveClass(...uiCompactPopupFooterPadding.split(" "));
  });

  it("has a Close button and no Back button", () => {
    renderShell(true);
    const dialog = within(screen.getByRole("dialog", { name: "Short Form" }));

    expect(dialog.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(dialog.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
  });

  it("keeps an asynchronous form submission busy until it settles", async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onSubmit = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          finish = () => {
            resolve(false);
          };
        })
    );
    render(
      <CustomFormShell
        title="Apply"
        canSubmit
        submitLabel="Save"
        onSubmit={onSubmit}
        onClose={vi.fn()}
      >
        <FormField label="Value" value="1" onChange={() => undefined} />
      </CustomFormShell>
    );

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("button", { name: /Saving/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "Value" }), "{Enter}");
    expect(onSubmit).toHaveBeenCalledOnce();

    await act(async () => finish());
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  it("presses a focused button inside the form on Enter, without sending the form", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onPick = vi.fn();
    render(
      <CustomFormShell
        title="Choices"
        canSubmit
        submitLabel="Save"
        onSubmit={onSubmit}
        onClose={vi.fn()}
      >
        <button type="button" onClick={onPick}>
          Pick one
        </button>
      </CustomFormShell>
    );

    screen.getByRole("button", { name: "Pick one" }).focus();
    await user.keyboard("{Enter}");

    expect(onPick).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("spaces the Required note above the buttons unless the note is switched off", () => {
    const shell = (showRequiredNote?: boolean) => (
      <CustomFormShell
        title="Note"
        canSubmit
        submitLabel="Save"
        onSubmit={vi.fn()}
        onClose={vi.fn()}
        showRequiredNote={showRequiredNote}
      >
        <p>Body</p>
      </CustomFormShell>
    );
    const view = render(shell());
    const note = screen.getByText("Required");
    expect(note.parentElement).toHaveClass(uiStackBody);
    expect(note.nextElementSibling).toContainElement(screen.getByRole("button", { name: "Save" }));

    view.rerender(shell(false));
    expect(screen.queryByText("Required")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("stays mounted but hidden while suspended", () => {
    render(
      <CustomFormShell
        title="Behind"
        canSubmit
        submitLabel="Save"
        onSubmit={vi.fn()}
        onClose={vi.fn()}
        suspended
      >
        <p>Body</p>
      </CustomFormShell>
    );

    expect(document.querySelector('dialog[aria-label="Behind"]')).toHaveAttribute(
      "data-modal-suspended",
      "true"
    );
  });

  it.each([
    ["the form cannot be submitted", false, false],
    ["the form is saving", true, true],
  ])("ignores Enter while %s", async (_label, canSubmit, saving) => {
    const user = userEvent.setup();
    const { onSubmit } = renderShell(canSubmit, saving);

    await user.type(screen.getByRole("textbox", { name: "Display Name" }), "{Enter}");

    expect(onSubmit).not.toHaveBeenCalled();
  });
});
