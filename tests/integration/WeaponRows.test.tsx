// tests/integration/WeaponRows.test.tsx
// The weapon quality row and the custom ammo row share the button row and the shared box widths.
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { AmmoPicker } from "../../src/pages/CharacterSheet/weapons/AmmoPicker";
import { WeaponQualitySelector } from "../../src/pages/CharacterSheet/weapons/weaponShared";
import {
  editableInputClass,
  editableInputLargeClass,
  uiButtonRow,
} from "../../src/ui/styles/editableStyles";
import { uiFillWidth } from "../../src/ui/styles/fieldStyles";

describe("weapon quality row", () => {
  it("keeps a narrow Value box and Add beside the field, which fills the space left", () => {
    render(
      <WeaponQualitySelector
        selected={[]}
        pendingQuality="Blast"
        needsParameter
        parameterValue="3"
        canConfirm
        onParameterValueChange={vi.fn()}
        onOpenPicker={vi.fn()}
        onConfirmPending={vi.fn()}
        onRemove={vi.fn()}
      />
    );

    const value = screen.getByRole("textbox", { name: "Blast value" });
    expect(value).toHaveClass(...editableInputClass(true, "narrow").split(" "));
    expect(value).not.toHaveClass("w-full", "w-20");
    expect(value.parentElement).toHaveClass(...uiButtonRow.split(" "));
    const field = screen.getByRole("button", { name: "Qualities" }).parentElement;
    expect(field).toHaveClass(...uiFillWidth.split(" "));
    expect(field?.parentElement).toBe(value.parentElement);
  });
});

describe("custom ammo row", () => {
  it("is a large box filling the row beside Add", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<AmmoPicker existingNames={new Set()} onSelect={onSelect} onClose={vi.fn()} />);

    const input = screen.getByPlaceholderText("Ammo name…");
    expect(input).toHaveClass(...editableInputLargeClass(true, "fill").split(" "));
    expect(input.parentElement).toHaveClass(...uiButtonRow.split(" "));
    expect(input.parentElement).not.toHaveClass("items-center");

    await user.type(input, "Hand loads");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(onSelect).toHaveBeenCalledWith("Hand loads");
  });
});
