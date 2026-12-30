import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { CorruptionMalignancyPicker } from "../../src/mechanics/corruption/CorruptionMalignancyPicker";
import { uiFocusRing } from "../../src/ui/styles/buttonStyles";
import { uiNumberFieldWithoutArrows } from "../../src/ui/styles/fieldStyles";

function setup(editable = true) {
  const onAdd = vi.fn();
  const onClose = vi.fn();
  render(
    <CorruptionMalignancyPicker
      existingReferenceIds={new Set()}
      editable={editable}
      onAdd={onAdd}
      onClose={onClose}
    />
  );
  return { onAdd, onClose };
}

describe("CorruptionMalignancyPicker roll-capture sub-screen", () => {
  it("adds a malignancy with no characteristic modifier immediately, with no sub-screen", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup();

    await user.click(screen.getByText("Witch-mark", { selector: "div" }));

    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ referenceId: "witch-mark" }));
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  });

  it("shows a roll-capture sub-screen for Palsy (-1d10 Agility), disabled until filled", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup();

    await user.click(screen.getByText("Palsy", { selector: "div" }));

    const addButton = screen.getByRole("button", { name: "Add Malignancy" });
    expect(addButton).toBeDisabled();

    const roll = screen.getByRole("spinbutton", { name: "Agility Roll (1d10)" });
    expect(roll).toHaveAttribute("min", "1");
    expect(roll).toHaveAttribute("max", "10");
    expect(roll).toHaveClass(...uiNumberFieldWithoutArrows.split(" "), ...uiFocusRing.split(" "));
    await user.type(roll, "6");
    expect(addButton).not.toBeDisabled();

    await user.click(addButton);
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ referenceId: "palsy", rolledModifiers: { ag: 6 } })
    );
  });

  it.each(["0", "11"])("keeps Add disabled for an out-of-range roll of %s", async (roll) => {
    const user = userEvent.setup();
    const { onAdd } = setup();

    await user.click(screen.getByText("Palsy", { selector: "div" }));
    const addButton = screen.getByRole("button", { name: "Add Malignancy" });

    await user.type(screen.getByRole("spinbutton"), roll);
    expect(addButton).toBeDisabled();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("returns from the roll screen with the Close cross, not a Back arrow", async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByText("Palsy", { selector: "div" }));
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByText("Witch-mark", { selector: "div" })).toBeInTheDocument();
  });

  it("excludes a malignancy already on the character from the list", () => {
    render(
      <CorruptionMalignancyPicker
        existingReferenceIds={new Set(["witch-mark"])}
        editable
        onAdd={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByText("Witch-mark", { selector: "div" })).not.toBeInTheDocument();
  });

  it("adds a custom malignancy with a name, origin, and rules text", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup();

    await user.click(screen.getByRole("button", { name: "Add Custom Malignancy" }));
    const addButton = screen.getByRole("button", { name: "Add Malignancy" });
    expect(addButton).toBeDisabled();

    await user.type(screen.getByPlaceholderText("Name the malignancy..."), "Weeping Eyes");
    expect(addButton).toBeDisabled();

    await user.click(screen.getByRole("radio", { name: "Custom" }));
    expect(addButton).toBeDisabled();

    await user.type(
      screen.getByPlaceholderText("What this malignancy does..."),
      "Eyes that weep blood."
    );
    expect(addButton).not.toBeDisabled();

    await user.click(addButton);
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Weeping Eyes",
        effect: "Eyes that weep blood.",
        source: "Custom",
        custom: true,
      })
    );
  });
});

describe("CorruptionMalignancyPicker editable=false", () => {
  it("shows a View title, ignores row clicks, and hides the custom-add action", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup(false);

    expect(screen.getByRole("dialog", { name: "View Malignancies" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Custom Malignancy" })).not.toBeInTheDocument();

    await user.click(screen.getByText("Witch-mark", { selector: "div" }));
    expect(onAdd).not.toHaveBeenCalled();
  });
});
