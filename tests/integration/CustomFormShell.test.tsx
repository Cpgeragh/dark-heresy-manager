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
