import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { PickerField } from "../../src/ui/pickers/PickerField";
import { uiRoundedDividedEntry, uiUnderLabel } from "../../src/ui/styles/editableStyles";
import { colourHeadingAccent } from "../../src/ui/styles/colourTokens";
import { uiFieldLabelGap } from "../../src/ui/styles/marginStyles";
import { uiTouchHeight } from "../../src/ui/styles/sizeStyles";

describe("PickerField", () => {
  it("fills on hover and shrinks on press while it can be used", async () => {
    const onClick = vi.fn();
    render(
      <PickerField id="rarity" label="Rarity" value="Rare" placeholder="Choose" onClick={onClick} />
    );

    const field = screen.getByRole("button", { name: /Rarity/ });
    expect(field).toHaveClass(...uiRoundedDividedEntry.split(" "), uiTouchHeight);
    expect(field).not.toHaveClass("border");
    expect(field.querySelector("svg")).toHaveClass(colourHeadingAccent, "rotate-90");
    expect(field).toHaveClass("enabled:hover:bg-slate-800", "active:scale-press", "transition");

    await userEvent.click(field);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("gets neither hover nor press while disabled", () => {
    render(
      <PickerField
        id="rarity"
        label="Rarity"
        value="Rare"
        placeholder="Choose"
        onClick={vi.fn()}
        disabled
      />
    );

    const field = screen.getByRole("button", { name: /Rarity/ });
    expect(field).toBeDisabled();
    expect(field).not.toHaveClass("enabled:hover:bg-slate-800");
    expect(field).not.toHaveClass("active:scale-press");
    expect(field.querySelector("svg")).toBeNull();
  });

  it("keeps metadata inside the picker and its label action independent", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const showInfo = vi.fn();
    render(
      <PickerField
        label="Homeworld"
        ariaLabel="Change Homeworld"
        value="Hive World"
        placeholder="Select homeworld"
        metadata={<span>Core Rulebook</span>}
        labelAction={<button onClick={showInfo}>Homeworld information</button>}
        onClick={onClick}
      />
    );

    const field = screen.getByRole("button", { name: "Change Homeworld" });
    const info = screen.getByRole("button", { name: "Homeworld information" });
    expect(field).toContainElement(screen.getByText("Core Rulebook"));
    expect(field).toHaveAccessibleDescription("Hive World Core Rulebook");
    expect(info.parentElement).toHaveClass(uiFieldLabelGap);

    await user.click(info);
    expect(showInfo).toHaveBeenCalledOnce();
    expect(onClick).not.toHaveBeenCalled();
    await user.click(screen.getByText("Core Rulebook"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("uses the same tile for a read-only value", () => {
    render(<PickerField label="Rank" value="Trooper" placeholder="Select a career first" />);

    const tile = screen.getByText("Trooper").parentElement!;
    expect(tile).toHaveClass(...uiRoundedDividedEntry.split(" "), uiTouchHeight);
    expect(tile.querySelector("svg")).toBeNull();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("PickerField label gap", () => {
  it("puts the shared form-field gap under its label, and none without one", () => {
    const { rerender } = render(
      <PickerField id="rarity" label="Rarity" placeholder="Choose" onClick={vi.fn()} />
    );
    expect(screen.getByText("Rarity", { selector: "label" })).toHaveClass(uiFieldLabelGap);
    expect(screen.getByRole("button", { name: /Rarity/ })).not.toHaveClass(uiUnderLabel);

    rerender(<PickerField id="rarity" ariaLabel="Rarity" placeholder="Choose" onClick={vi.fn()} />);
    expect(screen.queryByText("Rarity", { selector: "label" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rarity" })).not.toHaveClass(uiUnderLabel);
  });
});
