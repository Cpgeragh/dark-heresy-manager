import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { VitalsTab } from "../../src/pages/CharacterSheet/VitalsTab";
import { COUNTER_PATCH_OPTIONS } from "../../src/hooks/useOptimisticOverlay";
import { createEmptyCharacterData } from "../../src/utils/characterFactory";
import type { Character, WoundsBlock, FateBlock } from "../../src/types/Character";
import { editableTotalClass } from "../../src/ui/styles/editableStyles";

function makeCharacter(
  overrides: Partial<{ wounds: WoundsBlock; fate: FateBlock }> = {}
): Character {
  return {
    id: "char-1",
    ...createEmptyCharacterData({ campaignId: "c1", recoveryCode: "DH-TEST-0001" }),
    wounds: { total: 20, current: 10, criticalDamage: 0, fatigue: 0 },
    fate: { total: 3, current: 2 },
    ...overrides,
  };
}

function renderTab(
  overrides: Partial<{ wounds: WoundsBlock; fate: FateBlock }> = {},
  toughnessBonus = 4
) {
  const onUpdateWounds = vi.fn();
  const onUpdateFate = vi.fn();
  render(
    <VitalsTab
      character={makeCharacter(overrides)}
      editable
      toughnessBonus={toughnessBonus}
      onUpdateWounds={onUpdateWounds}
      onUpdateFate={onUpdateFate}
    />
  );
  return { onUpdateWounds, onUpdateFate };
}

describe("VitalsTab", () => {
  it("caps Current Wounds at Total Wounds", async () => {
    const user = userEvent.setup();
    const { onUpdateWounds } = renderTab({
      wounds: { total: 10, current: 10, criticalDamage: 0, fatigue: 0 },
    });

    const woundsSection = screen.getByText("Current Wounds").parentElement!;
    await user.click(within(woundsSection).getByRole("button", { name: "Increase" }));

    expect(onUpdateWounds).toHaveBeenCalledWith(
      expect.objectContaining({ current: 10 }),
      COUNTER_PATCH_OPTIONS
    );
  });

  it("caps Current Fate at Total Fate", async () => {
    const user = userEvent.setup();
    const { onUpdateFate } = renderTab({ fate: { total: 3, current: 3 } });

    const fateSection = screen.getByText("Current").parentElement!;
    await user.click(within(fateSection).getByRole("button", { name: "Increase" }));

    expect(onUpdateFate).toHaveBeenCalledWith(
      expect.objectContaining({ current: 3 }),
      COUNTER_PATCH_OPTIONS
    );
  });

  it("groups Critical Damage and Fatigue changes into an instant counter save", async () => {
    const user = userEvent.setup();
    const { onUpdateWounds } = renderTab();

    const criticalSection = screen.getByText("Critical Damage").parentElement!.parentElement!;
    await user.click(within(criticalSection).getByRole("button", { name: "Increase" }));
    expect(onUpdateWounds).toHaveBeenLastCalledWith(
      expect.objectContaining({ criticalDamage: 1 }),
      COUNTER_PATCH_OPTIONS
    );

    const fatigueSection = screen.getByText("Fatigue").parentElement!.parentElement!;
    await user.click(within(fatigueSection).getByRole("button", { name: "Increase" }));
    expect(onUpdateWounds).toHaveBeenLastCalledWith(
      expect.objectContaining({ fatigue: 1 }),
      COUNTER_PATCH_OPTIONS
    );
  });

  it("does not group a typed Total Wounds change", () => {
    const { onUpdateWounds } = renderTab();

    fireEvent.change(screen.getAllByRole("textbox")[0], { target: { value: "25" } });

    expect(onUpdateWounds).toHaveBeenLastCalledWith(expect.objectContaining({ total: 25 }));
  });

  it("shows an Unconscious label once Fatigue exceeds Toughness Bonus", () => {
    renderTab({ wounds: { total: 20, current: 10, criticalDamage: 0, fatigue: 5 } }, 4);
    expect(screen.getByText("Unconscious")).toBeInTheDocument();
  });

  it("shows no Unconscious label when Fatigue is within Toughness Bonus", () => {
    renderTab({ wounds: { total: 20, current: 10, criticalDamage: 0, fatigue: 4 } }, 4);
    expect(screen.queryByText("Unconscious")).not.toBeInTheDocument();
  });

  it("shows the Critical Damage, Fatigue, and Fate Points rule info modals", () => {
    renderTab();
    expect(
      screen.getByRole("button", { name: "Show information about Critical Damage" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show information about Fatigue" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show information about Using Fate Points" })
    ).toBeInTheDocument();
  });

  it("shows effective Wounds and the Talent sources without overwriting the base", () => {
    render(
      <VitalsTab
        character={makeCharacter()}
        editable
        toughnessBonus={4}
        talents={{
          homeworld: "",
          talents: [
            { uid: "s1", talentId: "sound-constitution", name: "Sound Constitution" },
            { uid: "s2", talentId: "sound-constitution", name: "Sound Constitution" },
          ],
          traits: [],
        }}
        onUpdateWounds={() => undefined}
        onUpdateFate={() => undefined}
      />
    );
    expect(screen.getByText("= 22 (+2)")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Total wounds" })).toHaveValue("20");
  });
});

describe("VitalsTab total boxes", () => {
  it.each(["Total wounds", "Total fate points"])("draws %s as the shared total box", (name) => {
    renderTab();

    expect(screen.getByRole("textbox", { name }).className).toBe(editableTotalClass());
  });
});
