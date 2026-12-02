import { describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { useState } from "react";
import { TalentPickerModal, type AnyListItem } from "../../src/mechanics/talents/TalentPickerModal";
import { TALENT_LIST } from "shared-rules";
import type { TalentEntry } from "../../src/types/Character";

// Real Guardsman Conscript data (careerAdvancesReference.ts): Sound Constitution,
// cost 100, repeatableAtThisRank: 3. Mechadendrite Use is Tech-Priest-flavoured
// and never appears on Guardsman's table at all, a genuine off-career example.
const soundConstitution = TALENT_LIST.find((t) => t.id === "sound-constitution")!;
const mechadendriteUse = TALENT_LIST.find((t) => t.id === "mechadendrite-use")!;
const mechadendriteOptions =
  mechadendriteUse.behaviour?.kind === "fixed-repeatable" ? mechadendriteUse.behaviour.options : [];
// Ordinary, non-repeatable, no career association at all, real precedent for
// "already owned once, should never reappear even on the All tab".
const chemGeld = TALENT_LIST.find((t) => t.id === "chem-geld")!;
// Real managed-elsewhere Weapon Training talent, excluded from this picker entirely.
const basicWeaponTraining = TALENT_LIST.find((t) => t.id === "basic-weapon-training")!;
const listData: AnyListItem[] = [
  soundConstitution,
  mechadendriteUse,
  chemGeld,
  basicWeaponTraining,
];

function renderPicker(overrides: Partial<React.ComponentProps<typeof TalentPickerModal>> = {}) {
  const onAdd = vi.fn();
  const onClose = vi.fn();
  render(
    <TalentPickerModal
      title="Add Talent"
      listData={listData}
      entries={[]}
      useTalentBehaviours
      editable
      isDM
      unlockedAllTabs
      onAdd={onAdd}
      onClose={onClose}
      career="Guardsman"
      rank="Conscript"
      {...overrides}
    />
  );
  return { onAdd, onClose };
}

function StatefulOverflowPicker() {
  const [entries, setEntries] = useState<TalentEntry[]>([]);
  return (
    <TalentPickerModal
      title="Add Talent"
      listData={listData}
      entries={entries}
      useTalentBehaviours
      editable
      isDM
      unlockedAllTabs
      onAdd={(entry) => setEntries((current) => [...current, entry])}
      onClose={() => undefined}
      career="Guardsman"
      rank="Conscript"
    />
  );
}

function ExhaustibleChoiceOverflowPicker() {
  const [entries, setEntries] = useState<TalentEntry[]>(() =>
    mechadendriteOptions.slice(0, -1).map((specialisation, index) => ({
      uid: `owned-${index}`,
      talentId: mechadendriteUse.id,
      name: `${mechadendriteUse.name} (${specialisation})`,
      specialisation,
    }))
  );
  return (
    <TalentPickerModal
      title="Add Talent"
      listData={[mechadendriteUse]}
      entries={entries}
      useTalentBehaviours
      editable
      isDM
      unlockedAllTabs
      onAdd={(entry) => setEntries((current) => [...current, entry])}
      onClose={() => undefined}
      career="Guardsman"
      rank="Conscript"
    />
  );
}

const unlockedPanel = () => within(screen.getByRole("tabpanel", { name: "Unlocked" }));
const allPanel = () => within(screen.getByRole("tabpanel", { name: "All" }));

async function openAllTab(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("tab", { name: "All" }));
}

describe("TalentPickerModal, career-aware Unlocked and All tabs", () => {
  it("shows only real, currently-costed talents on the Unlocked tab by default", () => {
    renderPicker();
    expect(screen.getByRole("tab", { name: "Unlocked" })).toHaveAttribute("aria-selected", "true");
    expect(unlockedPanel().getByText("Sound Constitution")).toBeInTheDocument();
    expect(unlockedPanel().queryByText("Mechadendrite Use")).not.toBeInTheDocument();
  });

  it("offers no tabs unless the picker is asked for them", () => {
    renderPicker({ unlockedAllTabs: false });
    expect(screen.queryByRole("tab", { name: "All" })).not.toBeInTheDocument();
    expect(screen.queryByText("Mechadendrite Use")).not.toBeInTheDocument();
  });

  it("offers no tabs when the character has no career", () => {
    renderPicker({ career: undefined, rank: undefined });
    expect(screen.queryByRole("tab", { name: "All" })).not.toBeInTheDocument();
  });

  it("builds both lists and hides the one that is not showing", () => {
    renderPicker();
    expect(screen.getByRole("tabpanel", { name: "Unlocked" })).not.toHaveClass("hidden");
    expect(screen.getByRole("tabpanel", { name: "All" })).toHaveClass("hidden");
    expect(allPanel().getByText("Mechadendrite Use")).toBeInTheDocument();
  });

  it("adds a real-cost talent directly with no manual-cost prompt", async () => {
    const user = userEvent.setup();
    const { onAdd } = renderPicker();
    await user.click(screen.getByRole("button", { name: "Select Sound Constitution" }));
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        talentId: "sound-constitution",
        xpPurchase: { cost: 100, careerId: "guardsman", sourceRankId: "conscript" },
      })
    );
    expect(screen.queryByText("XP Cost")).not.toBeInTheDocument();
  });

  it("shows the row as waiting until the add is saved", async () => {
    const user = userEvent.setup();
    let settle: (saved: boolean) => void = () => {};
    const onAdd = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          settle = resolve;
        })
    );
    renderPicker({ onAdd });

    const row = screen.getByRole("button", { name: "Select Sound Constitution" });
    await user.click(row);
    expect(row).toBeDisabled();
    expect(row).toHaveAttribute("aria-busy", "true");

    await act(async () => {
      settle(true);
    });
    expect(row).toBeEnabled();
    expect(row).not.toHaveAttribute("aria-busy");
  });

  it("lists off-career talents on the All tab and leaves out what Unlocked already offers", async () => {
    const user = userEvent.setup();
    renderPicker();
    await openAllTab(user);

    expect(screen.getByRole("tabpanel", { name: "All" })).not.toHaveClass("hidden");
    expect(allPanel().getByText("Mechadendrite Use")).toBeInTheDocument();
    expect(allPanel().getByText("Chem Geld")).toBeInTheDocument();
    expect(allPanel().queryByText("Sound Constitution")).not.toBeInTheDocument();
    expect(unlockedPanel().getByText("Sound Constitution")).toBeInTheDocument();
  });

  it("keeps the All tab informational but blocks manual-cost purchases for a non-DM", async () => {
    const user = userEvent.setup();
    const { onAdd } = renderPicker({ isDM: false });
    await openAllTab(user);
    expect(allPanel().getByText("Mechadendrite Use")).toBeInTheDocument();
    expect(allPanel().queryByRole("button", { name: "Select Chem Geld" })).not.toBeInTheDocument();
    await user.click(allPanel().getByRole("button", { name: "Expand Chem Geld details" }));
    expect(screen.queryByText("XP Cost")).not.toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("always opens manual-cost for a plain talent clicked on the All tab", async () => {
    const user = userEvent.setup();
    const { onAdd } = renderPicker();
    await openAllTab(user);
    await user.click(allPanel().getByRole("button", { name: "Select Chem Geld" }));
    expect(screen.getByText("XP Cost")).toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("allows 0 as a valid manual cost, only blocks a blank field", async () => {
    const user = userEvent.setup();
    const { onAdd } = renderPicker();
    await openAllTab(user);
    await user.click(allPanel().getByRole("button", { name: "Select Chem Geld" }));
    const confirm = screen.getByRole("button", { name: "Buy Chem Geld" });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByPlaceholderText("0"), "0");
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        talentId: "chem-geld",
        manualCost: 0,
        xpPurchase: { cost: 0, careerId: "guardsman", purchasedAtRankId: "conscript" },
      })
    );
  });

  it("still opens the choice screen first for a grouped talent on the All tab, then manual-cost after choosing", async () => {
    const user = userEvent.setup();
    renderPicker();
    await openAllTab(user);
    await user.click(allPanel().getByRole("button", { name: "Select Mechadendrite Use" }));
    const dialog = screen.getByRole("dialog", { name: "Type" });
    await user.click(within(dialog).getByText("Optical"));
    expect(screen.getByText("XP Cost")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buy Mechadendrite Use" })).toBeInTheDocument();
  });

  it("returns a completed manual-cost choice to the same refreshed choice screen", async () => {
    const user = userEvent.setup();
    render(<StatefulOverflowPicker />);
    await openAllTab(user);
    await user.click(allPanel().getByRole("button", { name: "Select Mechadendrite Use" }));
    await user.click(within(screen.getByRole("dialog", { name: "Type" })).getByText("Optical"));
    await user.type(screen.getByPlaceholderText("0"), "100");
    await user.click(screen.getByRole("button", { name: "Buy Mechadendrite Use" }));

    const dialog = await screen.findByRole("dialog", { name: "Type" });
    expect(within(dialog).queryByText("Optical")).not.toBeInTheDocument();
    expect(within(dialog).getByText("Manipulator")).toBeInTheDocument();
  });

  it("returns to the All tab after the final available choice is bought", async () => {
    const user = userEvent.setup();
    const finalChoice = mechadendriteOptions.at(-1)!;
    render(<ExhaustibleChoiceOverflowPicker />);
    await openAllTab(user);
    await user.click(allPanel().getByRole("button", { name: "Select Mechadendrite Use" }));
    await user.click(within(screen.getByRole("dialog", { name: "Type" })).getByText(finalChoice));
    await user.type(screen.getByPlaceholderText("0"), "100");
    await user.click(screen.getByRole("button", { name: "Buy Mechadendrite Use" }));

    expect(await screen.findByRole("dialog", { name: "Add Talent" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Type" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "All" })).toHaveAttribute("aria-selected", "true");
  });

  it("removes an already-owned one-time talent from both tabs entirely", async () => {
    const user = userEvent.setup();
    const owned: TalentEntry[] = [{ uid: "1", talentId: "chem-geld", name: "Chem Geld" }];
    renderPicker({ entries: owned });
    await openAllTab(user);
    expect(screen.queryByText("Chem Geld")).not.toBeInTheDocument();
  });

  it("still excludes a managed-elsewhere Weapon Training talent from both tabs", async () => {
    const user = userEvent.setup();
    renderPicker();
    expect(screen.queryByText("Basic Weapon Training")).not.toBeInTheDocument();
    await openAllTab(user);
    expect(screen.queryByText("Basic Weapon Training")).not.toBeInTheDocument();
  });

  it("returns to the All tab, not the Unlocked tab, after closing a manual-cost entry", async () => {
    const user = userEvent.setup();
    renderPicker();
    await openAllTab(user);
    await user.click(allPanel().getByRole("button", { name: "Select Chem Geld" }));
    expect(screen.getByText("XP Cost")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));
    const dialog = screen.getByRole("dialog", { name: "Add Talent" });
    expect(within(dialog).getByRole("tab", { name: "All" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(within(dialog).queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    expect(allPanel().getByText("Mechadendrite Use")).toBeInTheDocument();
  });

  it("moves custom items onto the All tab only, not the Unlocked tab", async () => {
    const user = userEvent.setup();
    const onSelectCustomItem = vi.fn();
    const customItems = [
      {
        id: "custom-1",
        status: "draft" as const,
        name: "Homebrew Talent",
        creator: { userId: "u1" },
        data: {},
      },
    ];
    renderPicker({ customItems: customItems as never, onSelectCustomItem });
    expect(unlockedPanel().queryByText("Homebrew Talent")).not.toBeInTheDocument();
    await openAllTab(user);
    await user.click(allPanel().getByRole("button", { name: "Select Homebrew Talent" }));
    expect(onSelectCustomItem).toHaveBeenCalledOnce();
  });

  it("shows the Draft or Published word on a custom trait card in the All tab", async () => {
    const user = userEvent.setup();
    const customItems = [
      {
        id: "custom-1",
        status: "draft" as const,
        name: "Homebrew Draft",
        creator: { userId: "u1" },
        latestVersionId: "v1",
        data: {},
      },
      {
        id: "custom-2",
        status: "published" as const,
        name: "Homebrew Published",
        creator: { userId: "u1" },
        latestVersionId: "v1",
        publishedVersionId: "v1",
        data: {},
      },
    ];
    renderPicker({ customItems: customItems as never });
    await openAllTab(user);

    const draftCard = allPanel()
      .getByRole("button", { name: "Select Homebrew Draft" })
      .closest(".overflow-hidden") as HTMLElement;
    const publishedCard = allPanel()
      .getByRole("button", { name: "Select Homebrew Published" })
      .closest(".overflow-hidden") as HTMLElement;
    expect(within(draftCard).getByText("draft")).toBeInTheDocument();
    expect(within(publishedCard).getByText("published")).toBeInTheDocument();
  });
});
