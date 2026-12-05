import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { VitalsTab } from "../../src/pages/CharacterSheet/VitalsTab";
import { COUNTER_PATCH_OPTIONS } from "../../src/hooks/useOptimisticOverlay";
import { createEmptyCharacterData } from "../../src/utils/characterFactory";
import type { Character, WoundsBlock, FateBlock } from "../../src/types/Character";
import {
  editableTotalClass,
  uiCell,
  uiFourSplitCells,
  uiTwoSplitCells,
} from "../../src/ui/styles/editableStyles";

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

describe("VitalsTab split boxes", () => {
  const boxOf = (text: string) => screen.getByText(text).closest("section")!;
  const cellsOf = (text: string) => Array.from(boxOf(text).firstElementChild!.children);

  it("splits Combat Status into four values by lines, with no box inside the box", () => {
    renderTab();

    const cells = cellsOf("Critical Damage");
    expect(cells).toHaveLength(4);
    cells.forEach((cell, index) => expect(cell.className).toBe(uiFourSplitCells[index]));
    expect(boxOf("Critical Damage").firstElementChild).toHaveClass("grid-cols-2", "sm:grid-cols-4");
  });

  it("splits Fate Points into Total and Current by one line", () => {
    renderTab();

    const cells = cellsOf("Current");
    expect(cells).toHaveLength(2);
    cells.forEach((cell, index) => expect(cell.className).toBe(uiTwoSplitCells[index]));
  });

  it("draws no box inside either of the two boxes", () => {
    renderTab();

    for (const text of ["Critical Damage", "Current"]) {
      expect(boxOf(text).querySelector(`[class*="${uiCell}"]`)).toBeNull();
    }
  });
});

describe("VitalsTab lowering a total", () => {
  const type = (name: string, value: string) =>
    fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
  const leave = async (name: string) => {
    await act(async () => {
      fireEvent.blur(screen.getByRole("textbox", { name }));
    });
  };

  it("lowers current Wounds to the new total once the box is left", async () => {
    const { onUpdateWounds } = renderTab();

    type("Total wounds", "8");
    expect(onUpdateWounds).toHaveBeenCalledTimes(1);

    await leave("Total wounds");

    expect(onUpdateWounds).toHaveBeenLastCalledWith(
      expect.objectContaining({ total: 8, current: 8 })
    );
  });

  it("judges only the finished number, not the digits typed on the way", async () => {
    const { onUpdateWounds } = renderTab();

    type("Total wounds", "1");
    type("Total wounds", "12");
    await leave("Total wounds");

    expect(onUpdateWounds).toHaveBeenCalledTimes(2);
    expect(onUpdateWounds).toHaveBeenLastCalledWith(
      expect.objectContaining({ total: 12, current: 10 })
    );
  });

  it("lowers current Fate Points in the same way", async () => {
    const { onUpdateFate } = renderTab({ fate: { total: 3, current: 3 } });

    type("Total fate points", "1");
    await leave("Total fate points");

    expect(onUpdateFate).toHaveBeenLastCalledWith({ total: 1, current: 1 });
  });

  it("changes nothing when a box is left without typing", async () => {
    const { onUpdateWounds, onUpdateFate } = renderTab({ fate: { total: 1, current: 3 } });

    await leave("Total wounds");
    await leave("Total fate points");

    expect(onUpdateWounds).not.toHaveBeenCalled();
    expect(onUpdateFate).not.toHaveBeenCalled();
  });

  it("allows for a talent bonus when judging the new total", async () => {
    const onUpdateWounds = vi.fn();
    render(
      <VitalsTab
        character={makeCharacter({
          wounds: { total: 20, current: 22, criticalDamage: 0, fatigue: 0 },
        })}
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
        onUpdateWounds={onUpdateWounds}
        onUpdateFate={vi.fn()}
      />
    );

    type("Total wounds", "15");
    await leave("Total wounds");

    expect(onUpdateWounds).toHaveBeenLastCalledWith(
      expect.objectContaining({ total: 15, current: 17 })
    );
  });

  it("waits for the typed total to save before sending the lowering", async () => {
    let finish: () => void = () => undefined;
    const onUpdateWounds = vi.fn().mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve;
      })
    );
    render(
      <VitalsTab
        character={makeCharacter()}
        editable
        toughnessBonus={4}
        onUpdateWounds={onUpdateWounds}
        onUpdateFate={vi.fn()}
      />
    );

    type("Total wounds", "8");
    await leave("Total wounds");
    expect(onUpdateWounds).toHaveBeenCalledTimes(1);

    await act(async () => {
      finish();
    });

    expect(onUpdateWounds).toHaveBeenCalledTimes(2);
  });
});
