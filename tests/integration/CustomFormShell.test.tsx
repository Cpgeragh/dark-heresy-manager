// tests/integration/CustomFormShell.test.tsx
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { FormField } from "../../src/components/FormField";
import { CustomFormShell } from "../../src/ui/forms/CustomFormShell";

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

  it("shows the Required note unless it is switched off", () => {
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
    expect(screen.getByText("Required")).toBeInTheDocument();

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
