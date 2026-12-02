import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { MutationPicker } from "../../src/mechanics/corruption/MutationPicker";

function setup(tier: "minor" | "major" = "minor", editable = true) {
  const onAdd = vi.fn();
  const onClose = vi.fn();
  render(
    <MutationPicker
      tier={tier}
      existingReferenceIds={new Set()}
      editable={editable}
      onAdd={onAdd}
      onClose={onClose}
    />
  );
  return { onAdd, onClose };
}

describe("MutationPicker rows", () => {
  it("puts the information icon beside the name, shows no arrow even when a roll is needed, and has no Rules line", () => {
    setup();
    const flat = screen
      .getByText("Tough Hide", { selector: "div" })
      .closest<HTMLElement>(".overflow-hidden")!;
    const rolled = screen
      .getByText("Misshapen", { selector: "div" })
      .closest<HTMLElement>(".overflow-hidden")!;

    expect(
      within(flat).getByRole("button", { name: "Show information about Tough Hide" })
    ).toBeInTheDocument();
    expect(rolled.querySelector('[data-picker-arrow="right"]')).toBeNull();
    expect(flat.querySelector('[data-picker-arrow="right"]')).toBeNull();
    expect(screen.queryByText("Rules")).not.toBeInTheDocument();
  });
});

describe("MutationPicker roll-capture sub-screen", () => {
  it("adds a flat-only mutation immediately, with no sub-screen", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup();

    await user.click(screen.getByText("Tough Hide", { selector: "div" }));

    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ referenceId: "tough-hide" }));
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  });

  it("shows a roll-capture sub-screen for a mutation with a roll1d10 modifier, disabled until filled", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup();

    await user.click(screen.getByText("Misshapen", { selector: "div" }));

    const addButton = screen.getByRole("button", { name: "Add Minor Mutation" });
    expect(addButton).toBeDisabled();
    expect(onAdd).not.toHaveBeenCalled();

    await user.type(screen.getByRole("spinbutton"), "6");
    expect(addButton).not.toBeDisabled();

    await user.click(addButton);
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ referenceId: "misshapen", rolledModifiers: { ag: 6 } })
    );
  });

  it("requires both independent rolls for Tox Blood before the Add button enables", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup();

    await user.click(screen.getByText("Tox Blood", { selector: "div" }));

    const addButton = screen.getByRole("button", { name: "Add Minor Mutation" });
    const [intInput, felInput] = screen.getAllByRole("spinbutton");

    await user.type(intInput, "3");
    expect(addButton).toBeDisabled();

    await user.type(felInput, "8");
    expect(addButton).not.toBeDisabled();

    await user.click(addButton);
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ referenceId: "tox-blood", rolledModifiers: { int: 3, fel: 8 } })
    );
  });

  it("rejects an out-of-range roll: Add stays disabled", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup();

    await user.click(screen.getByText("Misshapen", { selector: "div" }));
    const addButton = screen.getByRole("button", { name: "Add Minor Mutation" });

    await user.type(screen.getByRole("spinbutton"), "11");
    expect(addButton).toBeDisabled();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("shows only the roll1d10 input for a mixed flat+roll major mutation (Aberration)", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup("major");

    await user.click(screen.getByText("Aberration", { selector: "div" }));

    // Strength/Agility/Fellowship are flat and need no input, only Intelligence rolls.
    expect(screen.getAllByRole("spinbutton")).toHaveLength(1);

    const addButton = screen.getByRole("button", { name: "Add Major Mutation" });
    expect(addButton).toBeDisabled();

    await user.type(screen.getByRole("spinbutton"), "4");
    await user.click(addButton);

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ referenceId: "aberration", rolledModifiers: { int: 4 } })
    );
  });

  it("excludes a mutation already on the character from the list", () => {
    render(
      <MutationPicker
        tier="minor"
        existingReferenceIds={new Set(["tough-hide"])}
        editable
        onAdd={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByText("Tough Hide", { selector: "div" })).not.toBeInTheDocument();
  });

  it("adds a custom mutation with a name, origin, and rules text", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup();

    await user.click(screen.getByRole("button", { name: "Add Custom Minor Mutation" }));
    const addButton = screen.getByRole("button", { name: "Add Minor Mutation" });
    expect(addButton).toBeDisabled();

    await user.type(screen.getByPlaceholderText("Name the mutation..."), "Extra Toes");
    expect(addButton).toBeDisabled();

    await user.click(screen.getByRole("radio", { name: "2nd Ed" }));
    expect(addButton).toBeDisabled();

    await user.type(screen.getByPlaceholderText("What this mutation does..."), "Just weird toes.");
    expect(addButton).not.toBeDisabled();

    await user.click(addButton);
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Extra Toes",
        effect: "Just weird toes.",
        source: "2nd Ed",
        custom: true,
      })
    );
  });
});

describe("MutationPicker form screens", () => {
  it("returns from the roll screen with the Close cross, not a Back arrow", async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByText("Misshapen", { selector: "div" }));
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByRole("dialog", { name: "Add Minor Mutation" })).toBeInTheDocument();
  });

  it("returns from the custom form with the Close cross, not a Back arrow", async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole("button", { name: "Add Custom Minor Mutation" }));
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByRole("dialog", { name: "Add Minor Mutation" })).toBeInTheDocument();
  });
});

describe("MutationPicker editable=false", () => {
  it("shows a View title, ignores row clicks, and hides the custom-add action", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup("minor", false);

    expect(screen.getByRole("dialog", { name: "View Minor Mutations" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add Custom Minor Mutation" })
    ).not.toBeInTheDocument();

    await user.click(screen.getByText("Tough Hide", { selector: "div" }));
    expect(onAdd).not.toHaveBeenCalled();
  });
});
