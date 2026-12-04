// tests/integration/ImplantPicker.test.tsx
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { ImplantPicker } from "../../src/pages/CharacterSheet/CyberneticsTab/ImplantPicker";
import { CYBERNETICS_REFERENCE } from "../../src/data/reference/cyberneticsReference";
import { SkillSource } from "../../src/types/SkillSource";
import { craftsmanshipValue } from "../../src/pages/CharacterSheet/CyberneticsTab/cyberneticsHelpers";
import { uiWidthMedium } from "../../src/ui/styles/widthStyles";

// "Auger Arrays" is a real reference entry with no requiresLocation and a
// fixed (non-variable) cost, so clicking it goes straight to the
// craftsmanship step with no location sub-step in between.
const IMPLANT_NAME = "Auger Arrays";
const VARIABLE_LOCATION_IMPLANT_NAME = "Karrikian Lock-Arm";
// A real Tech-Priest implant with no quality-tiered text and no location
// requirement, variable cost but a fixed real availability.
const NO_QUALITY_IMPLANT_NAME = "Electro-Graft";

function row(name: string): HTMLButtonElement {
  return (screen.queryByRole("button", { name: `Select ${name}` }) ??
    screen.getByRole("button", { name: `Expand ${name} details` })) as HTMLButtonElement;
}

function renderPicker(editable = true) {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  render(<ImplantPicker editable={editable} onSelect={onSelect} onClose={onClose} />);
  return { onSelect, onClose };
}

describe("ImplantPicker", () => {
  it("contains the complete IH implant set with its quality-specific costs", () => {
    const ihImplants = CYBERNETICS_REFERENCE.filter((item) => item.source === SkillSource.IH);
    const concealedWeaponBionic = ihImplants.find(
      (item) => item.id === "ih-concealed-weapon-bionic"
    );
    const hermeticInfusion = ihImplants.find((item) => item.id === "ih-hermetic-infusion");

    expect(ihImplants).toHaveLength(7);
    expect(concealedWeaponBionic).toBeDefined();
    expect(hermeticInfusion).toBeDefined();
    expect(craftsmanshipValue(concealedWeaponBionic!, "Poor")).toBe("150 Thrones");
    expect(craftsmanshipValue(concealedWeaponBionic!, "Common")).toBe("300 Thrones");
    expect(craftsmanshipValue(concealedWeaponBionic!, "Good")).toBe("750 Thrones");
    expect(craftsmanshipValue(hermeticInfusion!, "Good")).toBe("17,000 Thrones");
  });

  it("renders implants from reference data", () => {
    renderPicker();
    expect(screen.getAllByText(IMPLANT_NAME).length).toBeGreaterThan(0);
  });

  it("opens the craftsmanship step and calls onSelect with the chosen grade", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderPicker();
    await user.click(row(IMPLANT_NAME));
    expect(screen.getByText("Select craftsmanship quality:")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Good" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ name: IMPLANT_NAME }),
      "Good",
      undefined,
      undefined,
      undefined,
      "0 kg"
    );
  });

  it("keeps the list and every step at the medium size", async () => {
    const user = userEvent.setup();
    renderPicker();
    const shown = () => document.querySelector('dialog[data-modal-suspended="false"]');
    expect(shown()).toHaveClass(uiWidthMedium);

    await user.click(row(VARIABLE_LOCATION_IMPLANT_NAME));
    expect(shown()).toHaveClass(uiWidthMedium);
    await user.type(screen.getByLabelText(/Cost \(Thrones\)/), "2500");
    await user.click(screen.getByLabelText(/Rarity/));
    await user.click(screen.getByRole("button", { name: "Near Unique" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByText("Select installation side:")).toBeInTheDocument();
    expect(shown()).toHaveClass(uiWidthMedium);

    await user.click(screen.getByRole("button", { name: "Left Arm" }));
    expect(screen.getByText("Select craftsmanship quality:")).toBeInTheDocument();
    expect(shown()).toHaveClass(uiWidthMedium);
    expect(shown()).not.toHaveClass("max-w-md");
  });

  it("adds the weight typed on the weight step as kilograms", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderPicker();
    await user.click(row(IMPLANT_NAME));
    await user.click(screen.getByRole("button", { name: "Good" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.type(screen.getByLabelText(/Weight \(kg\)/), "3");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ name: IMPLANT_NAME }),
      "Good",
      undefined,
      undefined,
      undefined,
      "3 kg"
    );
  });

  it("returns from the weight step to the craftsmanship step with Back", async () => {
    const user = userEvent.setup();
    renderPicker();
    await user.click(row(IMPLANT_NAME));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Select craftsmanship quality:")).toBeInTheDocument();
  });

  it("does not open the craftsmanship step in read-only mode", async () => {
    const user = userEvent.setup();
    renderPicker(false);
    await user.click(row(IMPLANT_NAME));
    expect(screen.queryByText("Select craftsmanship quality:")).not.toBeInTheDocument();
  });

  it("carries assigned metadata through location and craftsmanship", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderPicker();

    await user.click(row(VARIABLE_LOCATION_IMPLANT_NAME));

    const continueButton = screen.getByRole("button", { name: "Continue" });
    await user.type(screen.getByLabelText(/Cost \(Thrones\)/), "2500");
    expect(continueButton).toBeDisabled();

    await user.click(screen.getByLabelText(/Rarity/));
    await user.click(screen.getByRole("button", { name: "Near Unique" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByText("Select installation side:")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Left Arm" }));
    expect(screen.getByText("Select craftsmanship quality:")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ name: VARIABLE_LOCATION_IMPLANT_NAME }),
      "Common",
      ["leftArm"],
      "2,500 Thrones",
      "Near Unique",
      "0 kg"
    );
  });

  it("shows the row label naming only the field actually missing", () => {
    renderPicker();
    fireEvent.click(
      screen.getByRole("button", { name: `Expand ${NO_QUALITY_IMPLANT_NAME} details` })
    );
    expect(screen.getByText("Cost assigned on add")).toBeInTheDocument();
    expect(screen.queryByText("Cost and availability assigned on add")).not.toBeInTheDocument();
    expect(screen.getByText("Varies")).toBeInTheDocument();
    expect(screen.queryByText(/₮/)).not.toBeInTheDocument();
  });

  it("hides the Craftsmanship line on a list card until a quality is chosen", () => {
    renderPicker();
    fireEvent.click(screen.getByRole("button", { name: `Expand ${IMPLANT_NAME} details` }));
    expect(screen.queryByText("Craftsmanship")).not.toBeInTheDocument();
  });

  it("only asks for cost, not rarity, for an item with a real fixed availability", async () => {
    const user = userEvent.setup();
    renderPicker();
    await user.click(row(NO_QUALITY_IMPLANT_NAME));

    expect(screen.getByLabelText(/Cost \(Thrones\)/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Rarity/)).not.toBeInTheDocument();
  });

  it("goes from the cost step straight to the weight step for an item with no quality data and no location", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderPicker();

    await user.click(row(NO_QUALITY_IMPLANT_NAME));
    await user.type(screen.getByLabelText(/Cost \(Thrones\)/), "0");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.queryByText("Select craftsmanship quality:")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ name: NO_QUALITY_IMPLANT_NAME }),
      undefined,
      undefined,
      "0 Thrones",
      undefined,
      "0 kg"
    );
  });

  it("returns from the weight step to the list for an item with no quality step", async () => {
    const user = userEvent.setup();
    renderPicker();

    await user.click(row(NO_QUALITY_IMPLANT_NAME));
    await user.type(screen.getByLabelText(/Cost \(Thrones\)/), "0");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.getByPlaceholderText("Search implants…")).toBeInTheDocument();
  });

  it("does not ask for a weight on the Concealed Weapon Bionic", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderPicker();

    await user.click(row("Concealed Weapon Bionic"));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.queryByLabelText(/Weight/)).not.toBeInTheDocument();
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Concealed Weapon Bionic" }),
      "Common",
      undefined,
      undefined,
      undefined
    );
  });
});
