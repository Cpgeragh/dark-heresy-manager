// tests/integration/MeleeCard.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { MeleeCard } from "../../src/pages/CharacterSheet/weapons/MeleeCard";
import { openCardSection } from "../utils/entryCard";
import type { MeleeWeapon } from "../../src/types/Character";

const baseWeapon: MeleeWeapon = {
  id: "w1",
  name: "Custom Chainsword",
  class: "Melee",
  damage: "1d10+3 R",
  pen: "2",
  weight: "3 kg",
  value: "500 Thrones",
  availability: "Rare",
  custom: true,
};

function renderCard(props: Partial<React.ComponentProps<typeof MeleeCard>> = {}) {
  const onRemove = vi.fn();
  const onAddUpgrade = vi.fn();
  const onRemoveUpgrade = vi.fn();
  const onUpdateQuantity = vi.fn();
  render(
    <MeleeCard
      weapon={baseWeapon}
      editable={true}
      strengthBonus={4}
      forceExpanded
      onRemove={onRemove}
      onAddUpgrade={onAddUpgrade}
      onRemoveUpgrade={onRemoveUpgrade}
      onUpdateQuantity={onUpdateQuantity}
      {...props}
    />
  );
  return { onRemove, onAddUpgrade, onRemoveUpgrade, onUpdateQuantity };
}

describe("MeleeCard shared header", () => {
  it("makes compatible upgrades available when a closed card is opened", async () => {
    const user = userEvent.setup();
    renderCard({ forceExpanded: false });
    expect(screen.queryByRole("button", { name: "Add Upgrade" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Expand Custom Chainsword details" }));
    await user.click(screen.getByRole("button", { name: "Add Upgrade" }));
    expect(screen.getByRole("dialog", { name: "Add Upgrade" })).toBeInTheDocument();
  });

  it("shows the Remove button in the closed header", () => {
    renderCard({ forceExpanded: false, isEquipped: false });
    expect(screen.queryByText("Qualities")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Custom Chainsword" })).toBeInTheDocument();
  });

  it("shows an information button beside the name even without a description", () => {
    renderCard();
    expect(
      screen.getByRole("button", { name: "Show information about Custom Chainsword" })
    ).toBeInTheDocument();
  });
});

describe("MeleeCard rules", () => {
  it("shows a Rules information button when the weapon has rules", () => {
    renderCard({ weapon: { ...baseWeapon, rules: "Reach 2m." } });
    expect(
      screen.getByRole("button", { name: "Show information about Custom Chainsword Rules" })
    ).toBeInTheDocument();
  });

  it("shows a hyphen on the Rules line when the weapon has no rules", () => {
    renderCard();
    expect(screen.getByText("Rules").parentElement).toHaveTextContent("Rules-");
  });
});

describe("MeleeCard upgrades", () => {
  it("opens the upgrade picker and adds a compatible upgrade", async () => {
    const user = userEvent.setup();
    const { onAddUpgrade } = renderCard();
    await user.click(screen.getByRole("button", { name: "Add Upgrade" }));
    expect(screen.getByText("Add Upgrade")).toBeInTheDocument();
    await user.click(screen.getByText("Mono"));
    expect(onAddUpgrade).toHaveBeenCalledWith("cr-mono");
  });

  it("removes a fitted upgrade", async () => {
    const user = userEvent.setup();
    const { onRemoveUpgrade } = renderCard({ weapon: { ...baseWeapon, upgrades: ["cr-mono"] } });
    openCardSection("Upgrades");
    // "Mono" also appears (hidden) in the not-yet-open InfoModal portal, so take the first match.
    const monoLabel = screen.getAllByText("Mono")[0];
    const removeBtn = monoLabel.parentElement!.querySelector("button")!;
    await user.click(removeBtn);
    expect(onRemoveUpgrade).not.toHaveBeenCalled();
    expect(screen.getByText("Remove Mono from this weapon?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onRemoveUpgrade).toHaveBeenCalledWith("cr-mono");
  });
});

describe("MeleeCard remove", () => {
  it("calls onRemove only after removal is confirmed", async () => {
    const user = userEvent.setup();
    const { onRemove } = renderCard();

    await user.click(screen.getByRole("button", { name: "Remove Custom Chainsword" }));
    expect(onRemove).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("shows no Remove button when the caller gives no removal", () => {
    renderCard({ integrated: true, onRemove: undefined });

    expect(
      screen.queryByRole("button", { name: "Remove Custom Chainsword" })
    ).not.toBeInTheDocument();
  });
});

describe("MeleeCard pistol ammo optimistic saves", () => {
  const pistolSword: MeleeWeapon = {
    id: "w2",
    name: "Chimera Pistol Sword",
    referenceId: "ih-chimera-pistol-sword",
    class: "Melee (Primitive)",
    damage: "1d10+1 R",
    pen: "2",
    alternateRangedAmmoEntries: [
      { id: "e1", name: "Charge Pack (Pistol)", clips: 1, rounds: 0, loaded: true },
      { id: "e2", name: "Homemade Slugs", clips: 0, rounds: 5, loaded: false },
    ],
  };

  async function openPistolProfile(onUpdateAlternateRangedAmmoEntries = vi.fn()) {
    const user = userEvent.setup();
    renderCard({ weapon: pistolSword, onUpdateAlternateRangedAmmoEntries });
    await user.click(screen.getByRole("button", { name: "Pistol" }));
    openCardSection("Ammo");
    return { user, onUpdateAlternateRangedAmmoEntries };
  }

  it("asks for an optimistic save when a different ammo type is marked as loaded", async () => {
    const { user, onUpdateAlternateRangedAmmoEntries } = await openPistolProfile();

    await user.click(screen.getByRole("button", { name: "Mark Homemade Slugs as loaded" }));

    expect(onUpdateAlternateRangedAmmoEntries).toHaveBeenCalledWith(
      [
        expect.objectContaining({ id: "e1", loaded: false }),
        expect.objectContaining({ id: "e2", loaded: true }),
      ],
      "e2",
      { optimistic: true }
    );
  });

  it("asks for confirmation and waits for the server when an ammo type is removed", async () => {
    const { user, onUpdateAlternateRangedAmmoEntries } = await openPistolProfile();

    await user.click(screen.getByRole("button", { name: "Remove Homemade Slugs" }));
    expect(onUpdateAlternateRangedAmmoEntries).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(onUpdateAlternateRangedAmmoEntries).toHaveBeenCalledWith(
      [expect.objectContaining({ id: "e1" })],
      "e1",
      undefined
    );
  });

  it("keeps the Remove pop-up open when removing an ammo type is refused", async () => {
    const { user, onUpdateAlternateRangedAmmoEntries } = await openPistolProfile(
      vi.fn().mockResolvedValue(false)
    );

    await user.click(screen.getByRole("button", { name: "Remove Homemade Slugs" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onUpdateAlternateRangedAmmoEntries).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

describe("MeleeCard equip toggle", () => {
  it("calls onToggleEquip when the equip button is clicked", async () => {
    const user = userEvent.setup();
    const onToggleEquip = vi.fn();
    renderCard({ onToggleEquip, isEquipped: false });
    await user.click(screen.getByRole("button", { name: "Equip" }));
    expect(onToggleEquip).toHaveBeenCalled();
  });
});

describe("MeleeCard class chips", () => {
  it("shows a Melee chip for a plain melee weapon", () => {
    renderCard();
    expect(screen.getByText("Melee")).toBeInTheDocument();
    expect(screen.queryByText("Thrown")).not.toBeInTheDocument();
  });

  it("shows both Melee and Thrown chips for a melee/thrown weapon", () => {
    renderCard({ weapon: { ...baseWeapon, class: "Melee / Thrown" } });
    expect(screen.getByText("Melee")).toBeInTheDocument();
    expect(screen.getByText("Thrown")).toBeInTheDocument();
  });
});

describe("MeleeCard thrown weapon", () => {
  it("shows a quantity stepper for a thrown melee weapon", () => {
    renderCard({ weapon: { ...baseWeapon, class: "Melee / Thrown", quantity: 3 } });
    expect(screen.getByText("Quantity")).toBeInTheDocument();
  });

  it("does not show a quantity stepper for a plain melee weapon", () => {
    renderCard();
    expect(screen.queryByText("Quantity")).not.toBeInTheDocument();
  });

  it("calls onUpdateQuantity when the stepper is incremented", async () => {
    const user = userEvent.setup();
    const { onUpdateQuantity } = renderCard({
      weapon: { ...baseWeapon, class: "Melee / Thrown", quantity: 3 },
    });
    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    expect(onUpdateQuantity).toHaveBeenCalledWith(4);
  });
});

describe("MeleeCard craftsmanship", () => {
  it("shows the craftsmanship description in an info modal", async () => {
    const user = userEvent.setup();
    renderCard();
    await user.click(screen.getByRole("button", { name: "Show information about Common Weapon" }));
    expect(screen.getByText(/no additional modifier/)).toBeInTheDocument();
  });
});

describe("MeleeCard Two-Handed quality", () => {
  it("shows Two-Handed in Qualities for a weapon whose reference has that flag", () => {
    renderCard({
      weapon: {
        id: "gw1",
        name: "Great Weapon",
        referenceId: "cr-great-weapon",
        damage: "2d10 R",
        pen: "2",
      },
    });
    expect(screen.getByText(/Two-Handed/)).toBeInTheDocument();
  });

  it("does not show Two-Handed for a weapon whose reference lacks the flag", () => {
    renderCard({
      weapon: { id: "s1", name: "Sword", referenceId: "cr-shield", damage: "1d5 I", pen: "0" },
    });
    expect(screen.queryByText(/Two-Handed/)).not.toBeInTheDocument();
  });
});

describe("MeleeCard labelled lines", () => {
  it("prints Craftsmanship, Qualities, Rules and Notes in the shared order", () => {
    renderCard();
    const labels = screen
      .getAllByText(/^(Craftsmanship|Qualities|Rules|Notes)$/)
      .map((label) => label.textContent);
    expect(labels).toEqual(["Craftsmanship", "Qualities", "Rules", "Notes"]);
  });
});

describe("MeleeCard Upgrades section", () => {
  it("starts closed and opens and closes from its own title", async () => {
    const user = userEvent.setup();
    renderCard();
    const upgrades = screen.getByRole("button", { name: "Upgrades" });

    expect(upgrades).toHaveAttribute("aria-expanded", "false");
    await user.click(upgrades);
    expect(upgrades).toHaveAttribute("aria-expanded", "true");
    await user.click(upgrades);
    expect(upgrades).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps Add Upgrade in reach while the section is closed", async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole("button", { name: "Add Upgrade" }));

    expect(screen.getByRole("dialog", { name: "Add Upgrade" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upgrades" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });
});
