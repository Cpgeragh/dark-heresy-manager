// tests/integration/EntryCellPickers.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { CellControl, EntryCell } from "../../src/ui/EntryCell";
import { UpgradeEntryCard } from "../../src/ui/UpgradeEntryCard";
import { AmmoPickerCard } from "../../src/pages/CharacterSheet/weapons/AmmoEntryRow";
import { AmmoPicker } from "../../src/pages/CharacterSheet/weapons/AmmoPicker";
import { AMMO_REFERENCE, formatAmmoName } from "../../src/data/reference/ammoReference";
import { DisorderRow, TraumaRow } from "../../src/mechanics/insanity/InsanityEntryLists";

const noop = () => undefined;

describe("EntryCell", () => {
  it("chooses on a tap anywhere on the cell, named after its label", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <EntryCell label="Flak" onSelect={onSelect}>
        <span>Cell text</span>
      </EntryCell>
    );

    await user.click(screen.getByText("Cell text"));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Select Flak" })).toBeInTheDocument();
  });

  it("only displays when there is no handler", () => {
    render(
      <EntryCell label="Flak">
        <span>Cell text</span>
      </EntryCell>
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Cell text")).toBeInTheDocument();
  });

  it("dims a disabled cell and offers no way to choose it", () => {
    render(
      <EntryCell label="Flak" onSelect={vi.fn()} disabled>
        <span>Cell text</span>
      </EntryCell>
    );

    expect(screen.queryByRole("button", { name: "Select Flak" })).not.toBeInTheDocument();
    expect(screen.getByText("Cell text").closest(".overflow-hidden")).toHaveClass("opacity-60");
  });

  it("keeps a control inside the cell working without choosing the cell", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onControl = vi.fn();
    render(
      <EntryCell label="Flak" onSelect={onSelect}>
        <CellControl>
          <button type="button" onClick={onControl}>
            Inside
          </button>
        </CellControl>
      </EntryCell>
    );

    await user.click(screen.getByRole("button", { name: "Inside" }));

    expect(onControl).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe("UpgradeEntryCard in a picker", () => {
  it("chooses on a tap, has no Remove, and keeps its Rules icon working on its own", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <UpgradeEntryCard
        name="Mono-edge"
        removeFrom="this weapon"
        editable={false}
        onRemove={noop}
        chips={<span>Chips</span>}
        rules={<p>Cuts through armour.</p>}
        onSelect={onSelect}
      />
    );

    expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show information about Mono-edge" }));
    expect(screen.getByRole("dialog", { name: "Mono-edge" })).toHaveTextContent(
      "Cuts through armour."
    );
    expect(onSelect).not.toHaveBeenCalled();

    await user.click(within(document.body).getByRole("button", { name: "Close" }));
    await user.click(screen.getByRole("button", { name: "Select Mono-edge" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

describe("AmmoPickerCard", () => {
  const ammo = AMMO_REFERENCE.find((entry) => entry.description) ?? AMMO_REFERENCE[0];
  const name = formatAmmoName(ammo.name);

  it("shows the name and its cost chips with no loaded dot, Remove, weight or counters", () => {
    render(<AmmoPickerCard ammo={ammo} onSelect={vi.fn()} />);

    expect(screen.getByText(name)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /loaded/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Clips")).not.toBeInTheDocument();
    expect(screen.queryByText("Rounds")).not.toBeInTheDocument();
    expect(screen.queryByText(/kg/)).not.toBeInTheDocument();
  });

  it("chooses on a tap", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<AmmoPickerCard ammo={ammo} onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: `Select ${name}` }));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("is dimmed and cannot be chosen when the type is already on the weapon", () => {
    render(<AmmoPickerCard ammo={ammo} disabled onSelect={vi.fn()} />);

    expect(screen.queryByRole("button", { name: `Select ${name}` })).not.toBeInTheDocument();
  });
});

describe("AmmoPicker", () => {
  it("lists ammunition as cells and closes after a choice", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onClose = vi.fn();
    const first = AMMO_REFERENCE[0];
    render(<AmmoPicker existingNames={new Set()} onSelect={onSelect} onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: `Select ${formatAmmoName(first.name)}` }));

    expect(onSelect).toHaveBeenCalledWith(formatAmmoName(first.name), first.id);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("disables a type the weapon already has", () => {
    const first = AMMO_REFERENCE[0];
    render(
      <AmmoPicker
        existingNames={new Set([formatAmmoName(first.name)])}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(
      screen.queryByRole("button", { name: `Select ${formatAmmoName(first.name)}` })
    ).not.toBeInTheDocument();
  });
});

describe("Disorder and Trauma cards in a picker", () => {
  it("shows a Disorder card with its type but no severity chip, and chooses on a tap", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <DisorderRow
        disorder={{
          id: "picker-1",
          type: "Phobia",
          name: "Fear of the Dead",
          severity: "Minor",
        }}
        editable={false}
        onRemove={noop}
        onEscalate={noop}
        preview
        onSelect={onSelect}
      />
    );

    expect(screen.getByText("Phobia")).toBeInTheDocument();
    expect(screen.queryByText("Minor")).not.toBeInTheDocument();
    expect(screen.queryByText("Notes")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Select Fear of the Dead" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("shows a Trauma card with its roll, no Notes line and no arrow", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <TraumaRow
        trauma={{ id: "picker-1", roll: "21-30", name: "Withdrawn and Quiet", effect: "Quiet." }}
        editable={false}
        onRemove={noop}
        preview
        onSelect={onSelect}
      />
    );

    expect(screen.getByText("21-30")).toBeInTheDocument();
    expect(screen.queryByText("Notes")).not.toBeInTheDocument();
    expect(document.querySelector('[data-picker-arrow="right"]')).toBeNull();
    await user.click(screen.getByRole("button", { name: "Select Withdrawn and Quiet" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
