import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { FloatingSpot } from "../../src/ui/FloatingSpot";
import { uiDividedRowList, uiRoundedDividedSurface } from "../../src/ui/styles/editableStyles";
import { uiPickerListPadding } from "../../src/ui/styles/paddingStyles";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { useState } from "react";

const recordComponentRenderMock = vi.hoisted(() => vi.fn());
vi.mock("../../src/performance/performanceMetrics", async () => {
  const actual = await vi.importActual<typeof import("../../src/performance/performanceMetrics")>(
    "../../src/performance/performanceMetrics"
  );
  return { ...actual, recordComponentRender: recordComponentRenderMock };
});

const { MOCK_TALENT_LIST } = vi.hoisted(() => ({
  MOCK_TALENT_LIST: [
    {
      id: "plain-talent",
      name: "Plain Talent",
      source: "CR",
      prerequisites: "Fel 30",
      hasSpecialisation: false,
    },
    {
      id: "spec-talent",
      name: "Spec Talent",
      source: "CR",
      hasSpecialisation: true,
      specialisationLabel: "Skill",
    },
    {
      id: "sound-constitution",
      name: "Sound Constitution",
      source: "CR",
      hasSpecialisation: false,
      repeatable: true,
      behaviour: { kind: "ranked" },
    },
    {
      id: "the-flesh-is-weak",
      name: "The Flesh is Weak",
      source: "LW",
      hasSpecialisation: false,
      repeatable: true,
      behaviour: { kind: "ranked", maxPurchases: 4 },
    },
    {
      id: "resistance",
      name: "Resistance",
      source: "CR",
      hasSpecialisation: true,
      repeatable: true,
      behaviour: { kind: "fixed-repeatable", options: ["Cold", "Fear"] },
    },
    {
      id: "hatred",
      name: "Hatred",
      source: "CR",
      hasSpecialisation: true,
      repeatable: true,
      specialisationLabel: "Group",
      behaviour: {
        kind: "hybrid",
        options: [
          { label: "Criminals", value: "Criminals" },
          { label: "Cult (specific)", detailLabel: "Cult", displayPrefix: "Cult" },
          { label: "Xeno (specific)", detailLabel: "Xeno", displayPrefix: "Xeno" },
        ],
      },
    },
    {
      id: "reformed-skin",
      name: "Reformed Skin",
      source: "LW",
      hasSpecialisation: true,
      repeatable: true,
      specialisationLabel: "Replacement",
      behaviour: { kind: "repeatable-free-text", detailLabel: "Replacement" },
    },
    {
      id: "minor-psychic-power",
      name: "Minor Psychic Power",
      source: "CR",
      hasSpecialisation: false,
      repeatable: true,
      behaviour: { kind: "psychic-purchase", powerGroup: "minor" },
    },
    { id: "psy-rating-1", name: "Psy Rating 1", source: "CR", hasSpecialisation: false },
    { id: "psy-rating-3", name: "Psy Rating 3", source: "CR", hasSpecialisation: false },
    { id: "psy-rating-4", name: "Psy Rating 4", source: "CR", hasSpecialisation: false },
    { id: "psy-rating-5", name: "Psy Rating 5", source: "CR", hasSpecialisation: false },
    { id: "psy-rating-6", name: "Psy Rating 6", source: "CR", hasSpecialisation: false },
    {
      id: "touched-by-the-fates",
      name: "Touched by the Fates",
      source: "DotDG",
      hasSpecialisation: false,
    },
    { id: "purity-of-flesh", name: "Purity of Flesh", source: "LW", hasSpecialisation: false },
    {
      id: "cult-briefing",
      name: "Cult Briefing",
      source: "DH",
      hasSpecialisation: true,
      behaviour: { kind: "fixed-single", options: ["Blood", "Culture", "Heretek", "Pleasure"] },
    },
    {
      id: "sicarius-tutoring",
      name: "Sicarius Tutoring",
      source: "DH",
      hasSpecialisation: true,
      behaviour: { kind: "fixed-single", options: ["Scum"] },
    },
    {
      id: "peer",
      name: "Peer",
      source: "CR",
      hasSpecialisation: true,
      repeatable: true,
      behaviour: { kind: "fixed-repeatable", options: ["Academics", "Workers"] },
    },
    { id: "chem-geld", name: "Chem Geld", source: "CR", hasSpecialisation: false },
    { id: "decadence", name: "Decadence", source: "CR", hasSpecialisation: false },
    { id: "autosanguine", name: "Autosanguine", source: "IH", hasSpecialisation: false },
    { id: "logis-implant", name: "Logis Implant", source: "IH", hasSpecialisation: false },
    { id: "orthoproxy", name: "Orthoproxy", source: "IH", hasSpecialisation: false },
    { id: "technical-knock", name: "Technical Knock", source: "CR", hasSpecialisation: false },
    { id: "the-power-within", name: "The Power Within", source: "LW", hasSpecialisation: false },
    {
      id: "basic-weapon-training",
      name: "Basic Weapon Training",
      source: "CR",
      hasSpecialisation: true,
      repeatable: true,
      behaviour: { kind: "managed-elsewhere" },
    },
    {
      id: "faith-talent",
      name: "Faith Talent",
      source: "BoM",
      hasSpecialisation: false,
      faithGroup: "mercy",
    },
    {
      id: "general-faith-talent",
      name: "General Faith Talent",
      source: "IH",
      hasSpecialisation: false,
      faithGroup: "general",
    },
    {
      id: "sign-faith-talent",
      name: "Sign Faith Talent",
      source: "BoM",
      hasSpecialisation: false,
      faithGroup: "sign",
    },
    {
      id: "wrath-faith-talent",
      name: "Wrath Faith Talent",
      source: "BoM",
      hasSpecialisation: false,
      faithGroup: "wrath",
    },
  ],
}));

vi.mock("shared-rules", async (importOriginal) => {
  const actual = await importOriginal<typeof import("shared-rules")>();
  return { ...actual, TALENT_LIST: MOCK_TALENT_LIST };
});

import { TalentsTab } from "../../src/mechanics/talents/TalentsTab";
import type { PsychicBlock, TalentEntry, TalentsAndTraitsBlock } from "../../src/types/Character";
import { openAllEntryCards, openPickerCard } from "../utils/entryCard";

const emptyPsychic: PsychicBlock = { psyRating: 0, minorPowers: [], majorPowers: [] };

function makeTalents(over: Partial<TalentsAndTraitsBlock> = {}): TalentsAndTraitsBlock {
  return { homeworld: "", talents: [], traits: [], ...over };
}

function entry(uid: string, talentId: string, name: string, specialisation?: string): TalentEntry {
  return { uid, talentId, name, ...(specialisation ? { specialisation } : {}) };
}

function purityWithRecordedCybernetic(): TalentEntry {
  return {
    ...entry("purity-1", "purity-of-flesh", "Purity of Flesh"),
    acquisition: {
      purity: {
        removedCyberneticIds: ["cyber-1"],
        removedCybernetics: [{ id: "cyber-1", name: "Mechadendrite", craftsmanship: "Common" }],
        qualifyingBionicsRemoved: 1,
        fatePointsGained: 0,
      },
    },
  };
}

function renderTab(props: Partial<React.ComponentProps<typeof TalentsTab>> = {}) {
  const onUpdateTalents = vi.fn();
  render(
    <TalentsTab
      talents={makeTalents()}
      psychic={emptyPsychic}
      editable
      onUpdateCharacter={async (partial) => {
        if (partial.talentsAndTraits) onUpdateTalents(partial.talentsAndTraits);
        return true;
      }}
      {...props}
    />
  );
  return { onUpdateTalents };
}

function modalScrollContainer(name: string): HTMLElement {
  const container = screen
    .getByRole("dialog", { name })
    .querySelector<HTMLElement>(".overflow-y-auto");
  if (!container) throw new Error(`No scroll container found in ${name}`);
  return container;
}

function StatefulTalentsTab() {
  const [talents, setTalents] = useState(makeTalents());
  return (
    <TalentsTab
      talents={talents}
      psychic={emptyPsychic}
      editable
      onUpdateCharacter={(partial) => {
        if (partial.talentsAndTraits) setTalents(partial.talentsAndTraits);
        return Promise.resolve(true);
      }}
      willpowerBonus={5}
    />
  );
}

describe("TalentsTab owned render boundary", () => {
  it("uses the shared character-entry geometry and normal chips", () => {
    renderTab({
      talents: makeTalents({ talents: [entry("owned-1", "plain-talent", "Plain Talent")] }),
    });
    openAllEntryCards();

    const [source] = screen.getAllByText("CR");
    expect(source).toHaveClass("h-6", "text-xs");
    expect(source).not.toHaveClass("h-5", "text-[10px]");
    expect(source.closest("div.rounded-lg")).toHaveClass("overflow-hidden");
    expect(source.parentElement?.parentElement).toHaveClass("px-3", "lg:px-4");
  });

  it("does not rebuild owned talent cards when a picker opens and closes", async () => {
    recordComponentRenderMock.mockClear();
    const user = userEvent.setup();
    renderTab({
      talents: makeTalents({ talents: [entry("owned-1", "plain-talent", "Plain Talent")] }),
    });
    const talentCardsRenderCount = () =>
      recordComponentRenderMock.mock.calls.filter(([name]) => name === "TalentCards").length;
    const initialRenderCount = talentCardsRenderCount();

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.keyboard("{Escape}");

    expect(initialRenderCount).toBeGreaterThan(0);
    expect(talentCardsRenderCount()).toBe(initialRenderCount);
  });
});

describe("TalentsTab", () => {
  it("uses the shared plus and eye controls", () => {
    const { unmount } = render(
      <TalentsTab
        talents={makeTalents()}
        psychic={emptyPsychic}
        editable
        onUpdateCharacter={async () => true}
      />
    );
    expect(screen.getAllByRole("button", { name: "Add Talent" }).length).toBeGreaterThan(0);
    unmount();
    render(
      <TalentsTab
        talents={makeTalents()}
        psychic={emptyPsychic}
        editable={false}
        onUpdateCharacter={async () => true}
      />
    );
    expect(screen.getAllByRole("button", { name: "View Talents" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Add Talent" })).not.toBeInTheDocument();
  });

  it("does not show selection feedback on Talent cards in View mode", async () => {
    const user = userEvent.setup();
    render(
      <TalentsTab
        talents={makeTalents()}
        psychic={emptyPsychic}
        editable={false}
        onUpdateCharacter={async () => true}
      />
    );
    await user.click(screen.getAllByRole("button", { name: "View Talents" })[0]);

    expect(screen.queryByRole("button", { name: "Select Plain Talent" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Expand Plain Talent details" })).toBeInTheDocument();
  });

  it("adds ordinary and specialised purchases", async () => {
    const user = userEvent.setup();
    const ordinary = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(await screen.findByRole("button", { name: "Select Plain Talent" }));
    expect(ordinary.onUpdateTalents.mock.calls[0][0].talents[0].name).toBe("Plain Talent");

    cleanup();
    const specialised = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(await screen.findByRole("button", { name: "Select Spec Talent" }));
    const dialog = screen.getByRole("dialog", { name: "Skill" });
    const add = within(dialog).getByRole("button", { name: "Add Spec Talent" });
    expect(add).toBeDisabled();
    await user.type(within(dialog).getByRole("textbox"), "Something");
    await user.click(add);
    expect(specialised.onUpdateTalents.mock.calls[0][0].talents[0].name).toBe(
      "Spec Talent (Something)"
    );
  });

  it("keeps the Talent picker open, removes finite choices, and retains repeatable Talents", async () => {
    const user = userEvent.setup();
    render(<StatefulTalentsTab />);
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);

    let dialog = screen.getByRole("dialog", { name: "Add Talent" });
    await user.click(within(dialog).getByRole("button", { name: "Select Plain Talent" }));
    dialog = screen.getByRole("dialog", { name: "Add Talent" });
    expect(within(dialog).queryByText("Plain Talent")).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Select Sound Constitution" }));
    dialog = screen.getByRole("dialog", { name: "Add Talent" });
    expect(within(dialog).getByText("Sound Constitution")).toBeInTheDocument();
    expect(
      within(openPickerCard(dialog, "Sound Constitution")).getByText("Owned: 1")
    ).toBeVisible();

    await user.click(within(dialog).getByRole("button", { name: "Select Sound Constitution" }));
    expect(
      within(openPickerCard(dialog, "Sound Constitution")).getByText("Owned: 2")
    ).toBeVisible();
  });

  it("restores the Talent list position after returning from a choice screen", async () => {
    const user = userEvent.setup();
    render(<StatefulTalentsTab />);
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);

    const list = modalScrollContainer("Add Talent");
    list.scrollTop = 180;
    fireEvent.scroll(list);
    await user.click(
      within(screen.getByRole("dialog", { name: "Add Talent" })).getByRole("button", {
        name: "Select Resistance",
      })
    );
    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(modalScrollContainer("Add Talent").scrollTop).toBe(180);
  });

  it("shows limited ranked ownership as a chip in the Talent picker", async () => {
    const user = userEvent.setup();
    const talents = makeTalents({
      talents: [
        entry("f1", "the-flesh-is-weak", "The Flesh is Weak"),
        entry("f2", "the-flesh-is-weak", "The Flesh is Weak"),
      ],
    });
    renderTab({ talents });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    const card = openPickerCard(
      screen.getByRole("dialog", { name: "Add Talent" }),
      "The Flesh is Weak"
    );
    expect(within(card).getByText("Owned: 2/4")).toBeInTheDocument();
  });

  it("returns to the open Talent picker after completing an acquisition", async () => {
    const user = userEvent.setup();
    render(<StatefulTalentsTab />);
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(
      within(screen.getByRole("dialog", { name: "Add Talent" })).getByRole("button", {
        name: "Select Touched by the Fates",
      })
    );
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    const dialog = await screen.findByRole("dialog", { name: "Add Talent" });
    expect(within(dialog).queryByText("Touched by the Fates")).not.toBeInTheDocument();
  });

  it("returns to the open Talent picker after cancelling an acquisition", async () => {
    const user = userEvent.setup();
    render(<StatefulTalentsTab />);
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(
      within(screen.getByRole("dialog", { name: "Add Talent" })).getByRole("button", {
        name: "Select Touched by the Fates",
      })
    );
    const acquisition = screen.getByRole("dialog", { name: "Touched by the Fates Acquisition" });
    expect(within(acquisition).queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    await user.click(within(acquisition).getByRole("button", { name: "Close" }));

    const dialog = await screen.findByRole("dialog", { name: "Add Talent" });
    expect(within(dialog).getByText("Touched by the Fates")).toBeInTheDocument();
  });

  it("keeps the Faith Talent picker open after adding", async () => {
    const user = userEvent.setup();
    render(<StatefulTalentsTab />);
    await user.click(screen.getAllByRole("button", { name: "Add Faith Talent" })[0]);
    let dialog = screen.getByRole("dialog", { name: "Add Faith Talent" });
    await user.click(within(dialog).getByRole("button", { name: "Select Faith Talent" }));
    dialog = screen.getByRole("dialog", { name: "Add Faith Talent" });
    expect(within(dialog).queryByText("Faith Talent")).not.toBeInTheDocument();
  });

  it("shows Faith Talents together with their four groups as chips", () => {
    renderTab({
      talents: makeTalents({
        talents: [
          entry("general", "general-faith-talent", "General Faith Talent"),
          entry("mercy", "faith-talent", "Faith Talent"),
          entry("sign", "sign-faith-talent", "Sign Faith Talent"),
          entry("wrath", "wrath-faith-talent", "Wrath Faith Talent"),
        ],
      }),
    });
    openAllEntryCards();

    expect(screen.queryByText("None.")).not.toBeInTheDocument();
    expect(screen.getAllByText("General")[0]).toHaveClass("text-slate-300");
    expect(screen.getAllByText("Emperor's Mercy")[0]).toHaveClass("text-emerald-300");
    expect(screen.getAllByText("Emperor's Sign")[0]).toHaveClass("text-violet-300");
    expect(screen.getAllByText("Emperor's Wrath")[0]).toHaveClass("text-amber-300");
  });

  it("uses separated navy tiles with title, source, and prerequisites", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Add Talent" });
    const list = within(dialog).getByTestId("talent-picker-card-list");
    expect(list).toHaveClass(...uiDividedRowList.split(" "), ...uiPickerListPadding.split(" "));
    const card = openPickerCard(dialog, "Plain Talent");
    expect(card).toHaveClass(...uiRoundedDividedSurface.split(" "));
    expect(card).not.toHaveClass("border");
    expect(within(card).getByText("CR")).toBeInTheDocument();
    expect(within(card).getByText("Prerequisites")).toBeInTheDocument();
    expect(within(card).getByText("Fel 30")).toBeInTheDocument();
  });

  it("shows no right arrow on a Talent card, even when selecting it opens a list of choices", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Add Talent" });

    for (const name of [
      "Sound Constitution",
      "Resistance",
      "Touched by the Fates",
      "Spec Talent",
    ]) {
      const card = within(dialog)
        .getByRole("button", { name: `Select ${name}` })
        .closest(".overflow-hidden");
      expect(card).not.toBeNull();
      expect(card!.querySelector('[data-picker-arrow="right"]')).toBeNull();
    }
  });

  it("returns from the text entry screen with the Close cross, not a Back arrow", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(
      within(screen.getByRole("dialog", { name: "Add Talent" })).getByRole("button", {
        name: "Select Spec Talent",
      })
    );

    const entry = screen.getByRole("dialog", { name: "Skill" });
    expect(within(entry).queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    await user.click(within(entry).getByRole("button", { name: "Close" }));
    expect(screen.getByRole("dialog", { name: "Add Talent" })).toBeInTheDocument();
  });

  it("excludes managed Weapon Training from the picker", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    expect(screen.queryByText("Basic Weapon Training")).not.toBeInTheDocument();
  });

  it("hides owned fixed choices and adds an available choice", async () => {
    const user = userEvent.setup();
    const talents = makeTalents({
      talents: [entry("r1", "resistance", "Resistance (Fear)", "Fear")],
    });
    const { onUpdateTalents } = renderTab({ talents });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Resistance" }));
    expect(screen.queryByText("Fear")).not.toBeInTheDocument();
    await user.click(screen.getByText("Cold"));
    expect(onUpdateTalents.mock.calls[0][0].talents[1]).toEqual(
      expect.objectContaining({ name: "Resistance (Cold)", specialisation: "Cold" })
    );
  });

  it("keeps a fixed-choice Talent screen open until its final choice is added", async () => {
    const user = userEvent.setup();
    render(<StatefulTalentsTab />);
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Resistance" }));

    let dialog = screen.getByRole("dialog", { name: "Choice" });
    await user.click(within(dialog).getByText("Cold"));

    dialog = screen.getByRole("dialog", { name: "Choice" });
    expect(within(dialog).queryByText("Cold")).not.toBeInTheDocument();
    expect(within(dialog).getByText("Fear")).toBeInTheDocument();
    await user.click(within(dialog).getByText("Fear"));

    expect(await screen.findByRole("dialog", { name: "Add Talent" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Choice" })).not.toBeInTheDocument();
  });

  it("supports Hatred fixed, Cult-specific, and Xeno-specific choices", async () => {
    const user = userEvent.setup();
    const fixed = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Hatred" }));
    await user.click(screen.getByText("Criminals"));
    expect(fixed.onUpdateTalents.mock.calls[0][0].talents[0].name).toBe("Hatred (Criminals)");

    cleanup();
    const cult = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Hatred" }));
    await user.click(screen.getByText("Cult (specific)"));
    await user.type(screen.getByPlaceholderText("Enter cult…"), "Red Redemption");
    await user.click(screen.getByRole("button", { name: "Add Hatred" }));
    expect(cult.onUpdateTalents.mock.calls[0][0].talents[0].name).toBe(
      "Hatred (Cult: Red Redemption)"
    );

    cleanup();
    const xeno = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Hatred" }));
    await user.click(screen.getByText("Xeno (specific)"));
    await user.type(screen.getByPlaceholderText("Enter xeno…"), "Orks");
    await user.click(screen.getByRole("button", { name: "Add Hatred" }));
    expect(xeno.onUpdateTalents.mock.calls[0][0].talents[0].name).toBe("Hatred (Xeno: Orks)");
  });

  it("requires a distinct Reformed Skin replacement case-insensitively", async () => {
    const user = userEvent.setup();
    const talents = makeTalents({
      talents: [entry("rs1", "reformed-skin", "Reformed Skin (Left Arm)", "Left Arm")],
    });
    renderTab({ talents });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Reformed Skin" }));
    await user.type(screen.getByPlaceholderText("Enter replacement…"), "left arm");
    expect(screen.getByText("That choice is already owned.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Reformed Skin" })).toBeDisabled();
  });

  it("creates Psychic purchases on Talents without selecting a power", async () => {
    const user = userEvent.setup();
    const { onUpdateTalents } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Minor Psychic Power" }));
    expect(onUpdateTalents.mock.calls[0][0].talents[0]).toEqual(
      expect.objectContaining({ talentId: "minor-psychic-power", name: "Minor Psychic Power" })
    );
  });

  it("records the purchase-time Willpower Bonus for Psy Rating grants", async () => {
    const user = userEvent.setup();
    const { onUpdateTalents } = renderTab({ willpowerBonus: 4 });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Psy Rating 1" }));
    expect(onUpdateTalents.mock.calls[0][0].talents[0]).toEqual(
      expect.objectContaining({
        talentId: "psy-rating-1",
        acquisition: expect.objectContaining({
          psyRatingWillpowerBonus: 4,
          psyRatingMinorPowerGrants: 2,
        }),
      })
    );
  });

  it("confirms and records Touched by the Fates through the character update", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({ willpowerBonus: 5, onUpdateCharacter });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Touched by the Fates" }));
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));
    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: [expect.objectContaining({ acquisition: { touchedByFatesPoints: 3 } })],
        }),
      })
    );
  });

  it("keeps an acquisition dialog open when its character save fails", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn().mockResolvedValue(false);
    renderTab({ willpowerBonus: 5, onUpdateCharacter });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Touched by the Fates" }));
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Apply and add Talent" })).toBeEnabled()
    );
    expect(screen.getByRole("button", { name: "Apply and add Talent" })).toBeInTheDocument();
    expect(onUpdateCharacter).toHaveBeenCalledOnce();
  });

  it("requires and records the Cult Briefing Blood training choice", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({ onUpdateCharacter });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Cult Briefing" }));
    await user.click(screen.getByText("Blood"));
    expect(screen.getByText("Required")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Melee Weapon Training" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Melee Weapon Training" })).getByRole("button", {
        name: "Chain",
      })
    );
    expect(screen.getByText("Required")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));
    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: [expect.objectContaining({ acquisition: { weaponTrainingId: "melee-chain" } })],
        }),
      })
    );
  });

  it("records the choices belonging to a Cult Briefing Culture Homeworld", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({ onUpdateCharacter });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Cult Briefing" }));
    await user.click(screen.getByText("Culture"));
    await user.click(screen.getByRole("button", { name: "Another Home World" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Another Home World" })).getByRole("button", {
        name: "Noble Born",
      })
    );
    await user.click(screen.getByRole("button", { name: /Additional Peer Group/ }));
    await user.click(screen.getByText("Mercantile"));
    await user.click(screen.getByRole("button", { name: "Apply Homeworld" }));
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));
    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: expect.arrayContaining([
            expect.objectContaining({
              acquisition: expect.objectContaining({
                homeworldId: "noble-born",
                homeworldTraitChoices: { peerGroup: "Mercantile" },
              }),
            }),
          ]),
        }),
      })
    );
  });

  it("allows an already-owned Cult Briefing Pleasure reward and records its source", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      talents: makeTalents({
        talents: [entry("chem", "chem-geld", "Chem Geld"), entry("dec", "decadence", "Decadence")],
      }),
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Cult Briefing" }));
    await user.click(screen.getByText("Pleasure"));
    await user.click(screen.getByRole("button", { name: "Granted Talent" }));

    const rewardPicker = screen.getByRole("dialog", { name: "Granted Talent" });
    expect(within(rewardPicker).getAllByText("Owned")).toHaveLength(2);
    await user.click(within(rewardPicker).getByRole("button", { name: "Chem Geld" }));
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: expect.arrayContaining([
            expect.objectContaining({
              talentId: "cult-briefing",
              acquisition: expect.objectContaining({ grantedTalentId: "chem-geld" }),
            }),
          ]),
        }),
      })
    );
  });

  it("allows an already-owned Cult Briefing Heretek reward", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      talents: makeTalents({
        talents: [
          entry("a", "autosanguine", "Autosanguine"),
          entry("l", "logis-implant", "Logis Implant"),
          entry("o", "orthoproxy", "Orthoproxy"),
          entry("t", "technical-knock", "Technical Knock"),
        ],
      }),
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Cult Briefing" }));
    await user.click(screen.getByText("Heretek"));
    await user.click(screen.getByRole("button", { name: "Granted Augmetic" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Granted Augmetic" })).getByRole("button", {
        name: "Optical Mechadendrite",
      })
    );
    await user.click(screen.getByRole("button", { name: "Granted Talent" }));

    const rewardPicker = screen.getByRole("dialog", { name: "Granted Talent" });
    expect(within(rewardPicker).getAllByText("Owned")).toHaveLength(4);
    await user.click(within(rewardPicker).getByRole("button", { name: "Technical Knock" }));
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: expect.arrayContaining([
            expect.objectContaining({
              acquisition: expect.objectContaining({ grantedTalentId: "technical-knock" }),
            }),
          ]),
        }),
      })
    );
  });

  it("allows already-owned Cult Briefing Blood training", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      weaponTraining: {
        trained: ["melee-chain", "melee-power", "melee-primitive", "melee-shock"],
        exoticWeapons: [],
      },
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Cult Briefing" }));
    await user.click(screen.getByText("Blood"));
    await user.click(screen.getByRole("button", { name: "Melee Weapon Training" }));

    const trainingPicker = screen.getByRole("dialog", { name: "Melee Weapon Training" });
    expect(within(trainingPicker).getAllByText("Owned")).toHaveLength(4);
    await user.click(within(trainingPicker).getByRole("button", { name: "Chain" }));
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: expect.arrayContaining([
            expect.objectContaining({ acquisition: { weaponTrainingId: "melee-chain" } }),
          ]),
        }),
      })
    );
  });

  it("allows an already-owned Sicarius Tutoring Scum Peer reward", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      talents: makeTalents({
        talents: [
          entry("pa", "peer", "Peer (Academics)", "Academics"),
          entry("pw", "peer", "Peer (Workers)", "Workers"),
        ],
      }),
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Sicarius Tutoring" }));
    await user.click(screen.getByText("Scum"));
    await user.click(screen.getByRole("button", { name: "Peer Group" }));

    const peerPicker = screen.getByRole("dialog", { name: "Peer Group" });
    expect(within(peerPicker).getAllByText("Owned")).toHaveLength(2);
    await user.click(within(peerPicker).getByRole("button", { name: "Academics" }));
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: expect.arrayContaining([
            expect.objectContaining({
              acquisition: expect.objectContaining({
                grantedTalentId: "peer",
                grantedTalentSpecialisation: "Academics",
              }),
            }),
          ]),
        }),
      })
    );
  });

  it("installs and links the Cult Briefing Heretek concealed weapon augmetic", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      onUpdateCharacter,
      cybernetics: [
        {
          id: "arm-1",
          referenceId: "cr-bionic-arm",
          name: "Bionic Arm",
          craftsmanship: "Common",
        },
      ],
      rangedWeapons: [{ id: "pistol-1", name: "Autopistol", class: "Pistol" }],
    });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Cult Briefing" }));
    await user.click(screen.getByText("Heretek"));

    expect(screen.getByText("Tech-Use will also count as Trained.")).toHaveClass("text-slate-300");
    expect(screen.queryByText("Questionable augmetic")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Granted Augmetic" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Granted Augmetic" })).getByRole("button", {
        name: "Concealed Weapon Bionic",
      })
    );
    await user.click(screen.getByRole("button", { name: "Existing Bionic Arm" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Existing Bionic Arm" })).getByRole("button", {
        name: "Bionic Arm",
      })
    );
    await user.click(screen.getByRole("button", { name: "Eligible Weapon" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Eligible Weapon" })).getByRole("button", {
        name: "Autopistol (Ranged)",
      })
    );
    await user.click(screen.getByRole("button", { name: "Granted Talent" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Granted Talent" })).getByRole("button", {
        name: "Autosanguine",
      })
    );
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        cybernetics: expect.arrayContaining([
          expect.objectContaining({
            referenceId: "ih-concealed-weapon-bionic",
            grantedByTalentEntryUid: expect.any(String),
            concealedWeapon: { armId: "arm-1", weaponId: "pistol-1", weaponType: "ranged" },
          }),
        ]),
        rangedWeapons: [
          expect.objectContaining({
            id: "pistol-1",
            concealedBionic: expect.objectContaining({ craftsmanship: "Common" }),
          }),
        ],
      })
    );
  });

  it("shows blocking Heretek requirements as readable errors", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Cult Briefing" }));
    await user.click(screen.getByText("Heretek"));
    await user.click(screen.getByRole("button", { name: "Granted Augmetic" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Granted Augmetic" })).getByRole("button", {
        name: "Concealed Weapon Bionic",
      })
    );

    expect(screen.getByText("Install a Bionic Arm first.")).toHaveClass("text-red-400");
    expect(
      screen.getByText("Add an unmodified pistol or one-handed melee weapon first.")
    ).toHaveClass("text-red-400");
    expect(screen.getByRole("button", { name: "Existing Bionic Arm" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Eligible Weapon" })).toBeDisabled();
  });

  it("shows Psy Rating acquisition consequences as readable result rows", async () => {
    const user = userEvent.setup();
    renderTab({ willpowerBonus: 5 });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Psy Rating 5" }));

    expect(screen.getByText("Willpower Bonus Recorded:")).toBeInTheDocument();
    expect(screen.getByText("Minor Powers Granted:")).toBeInTheDocument();
    expect(
      within(screen.getByText("Minor Powers Granted:").parentElement!).getByText("0")
    ).toBeInTheDocument();
    expect(screen.getByText("Major Powers Granted:")).toBeInTheDocument();
    expect(screen.queryByText(/No Minor Powers are granted/)).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("filters Known and New Psy Rating routes from the character's Disciplines", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      willpowerBonus: 5,
      psychic: { ...emptyPsychic, disciplines: ["Biomancy"] },
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Psy Rating 4" }));
    expect(screen.getByRole("button", { name: "Discipline" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Power Grant" }));
    const routePicker = screen.getByRole("dialog", { name: "Power Grant" });
    await user.click(
      within(routePicker).getByRole("button", { name: "Known Discipline: 3 powers" })
    );
    await user.click(screen.getByRole("button", { name: "Discipline" }));
    const knownPicker = screen.getByRole("dialog", { name: "Discipline" });
    expect(within(knownPicker).getByRole("button", { name: "Biomancy" })).toBeInTheDocument();
    expect(
      within(knownPicker).queryByRole("button", { name: "Telepathy" })
    ).not.toBeInTheDocument();
    await user.click(within(knownPicker).getByRole("button", { name: "Biomancy" }));

    expect(
      within(screen.getByText("Minor Powers Granted:").parentElement!).getByText("3")
    ).toBeInTheDocument();
    expect(
      within(screen.getByText("Major Powers Granted:").parentElement!).getByText("3")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));
    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: [
            expect.objectContaining({
              acquisition: expect.objectContaining({
                psyRatingDiscipline: "Biomancy",
                psyRatingNewDiscipline: false,
                psyRatingMinorPowerGrants: 3,
                psyRatingMajorPowerGrants: 3,
              }),
            }),
          ],
        }),
      })
    );
  });

  it("requires Psy Rating 3 to introduce an unknown Discipline", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      willpowerBonus: 5,
      psychic: { ...emptyPsychic, disciplines: ["Biomancy"] },
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Psy Rating 3" }));
    expect(screen.queryByRole("button", { name: "Power Grant" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Discipline" }));
    const disciplinePicker = screen.getByRole("dialog", { name: "Discipline" });
    expect(
      within(disciplinePicker).queryByRole("button", { name: "Biomancy" })
    ).not.toBeInTheDocument();
    await user.click(within(disciplinePicker).getByRole("button", { name: "Divination" }));
    expect(
      within(screen.getByText("Minor Powers Granted:").parentElement!).getByText("3")
    ).toBeInTheDocument();
    expect(
      within(screen.getByText("Major Powers Granted:").parentElement!).getByText("1")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));
    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        psychic: expect.objectContaining({ disciplines: ["Biomancy", "Divination"] }),
      })
    );
  });

  it("excludes known Disciplines from the New route and grants only one major power", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      willpowerBonus: 5,
      psychic: { ...emptyPsychic, disciplines: ["Biomancy"] },
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Psy Rating 6" }));
    await user.click(screen.getByRole("button", { name: "Power Grant" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Power Grant" })).getByRole("button", {
        name: "New Discipline: 1 power",
      })
    );
    await user.click(screen.getByRole("button", { name: "Discipline" }));
    const disciplinePicker = screen.getByRole("dialog", { name: "Discipline" });
    expect(
      within(disciplinePicker).queryByRole("button", { name: "Biomancy" })
    ).not.toBeInTheDocument();
    await user.click(within(disciplinePicker).getByRole("button", { name: "Telepathy" }));

    expect(
      within(screen.getByText("Minor Powers Granted:").parentElement!).getByText("0")
    ).toBeInTheDocument();
    expect(
      within(screen.getByText("Major Powers Granted:").parentElement!).getByText("1")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));
    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        psychic: expect.objectContaining({ disciplines: ["Biomancy", "Telepathy"] }),
        talentsAndTraits: expect.objectContaining({
          talents: [
            expect.objectContaining({
              acquisition: expect.objectContaining({
                psyRatingNewDiscipline: true,
                psyRatingMinorPowerGrants: 0,
                psyRatingMajorPowerGrants: 1,
              }),
            }),
          ],
        }),
      })
    );
  });

  it("deactivates a Discipline when its introducing Psy Rating Talent is removed", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    const psyRating = {
      ...entry("psy-3", "psy-rating-3", "Psy Rating 3"),
      acquisition: {
        psyRatingDiscipline: "Biomancy",
        psyRatingNewDiscipline: true,
        psyRatingMinorPowerGrants: 0,
        psyRatingMajorPowerGrants: 0,
      },
    };
    renderTab({
      talents: makeTalents({ talents: [psyRating] }),
      psychic: { ...emptyPsychic, disciplines: ["Biomancy"] },
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Remove Psy Rating 3" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({ talents: [] }),
        psychic: expect.objectContaining({ disciplines: [] }),
      })
    );
  });

  it("removes Purity cybernetics and their concealed-weapon links together", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      onUpdateCharacter,
      cybernetics: [{ id: "cyber-1", name: "Concealed Weapon Bionic", craftsmanship: "Common" }],
      rangedWeapons: [
        {
          id: "weapon-1",
          name: "Autopistol",
          concealedBionic: { cyberneticId: "cyber-1", craftsmanship: "Common" },
        },
      ],
    });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Purity of Flesh" }));
    expect(
      screen.queryByRole("checkbox", { name: /reviewed the removals/i })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        cybernetics: [],
        rangedWeapons: [expect.objectContaining({ id: "weapon-1", concealedBionic: undefined })],
        talentsAndTraits: expect.objectContaining({
          talents: [
            expect.objectContaining({
              acquisition: expect.objectContaining({
                purity: expect.objectContaining({
                  removedCyberneticIds: ["cyber-1"],
                  removedConcealedWeaponLinks: [
                    expect.objectContaining({
                      weaponId: "weapon-1",
                      weaponType: "ranged",
                      cyberneticId: "cyber-1",
                    }),
                  ],
                }),
              }),
            }),
          ],
        }),
      })
    );
  });

  it("automatically counts and removes installed implants and a custom integrated weapon", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      onUpdateCharacter,
      cybernetics: [
        { id: "arm", referenceId: "cr-bionic-arm", name: "Bionic Arm", craftsmanship: "Common" },
        {
          id: "leg",
          referenceId: "cr-bionic-locomotion",
          name: "Bionic Locomotion",
          craftsmanship: "Common",
        },
      ],
      meleeWeapons: [
        { id: "claw", name: "Claw", integrated: true, custom: true },
        { id: "sword", name: "Sword" },
      ],
    });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Purity of Flesh" }));

    expect(
      screen.getByText(
        "All 3 installed cybernetics, bionics, and integrated weapons will be removed."
      )
    ).toBeInTheDocument();
    expect(screen.getAllByText("Qualifies for Fate")).toHaveLength(3);
    expect(screen.getByText("Fate Points Gained:")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        cybernetics: [],
        meleeWeapons: [{ id: "sword", name: "Sword" }],
        talentsAndTraits: expect.objectContaining({
          talents: [
            expect.objectContaining({
              acquisition: expect.objectContaining({
                purity: expect.objectContaining({
                  qualifyingBionicsRemoved: 3,
                  fatePointsGained: 1,
                  removedIntegratedMeleeWeapons: [expect.objectContaining({ id: "claw" })],
                }),
              }),
            }),
          ],
        }),
      })
    );
  });

  it("selects life-critical removals from a large inventory and records separate Reformed Skin entries", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    const cybernetics = Array.from({ length: 10 }, (_, index) => ({
      id: `implant-${index + 1}`,
      name: `Implant ${index + 1}`,
      craftsmanship: "Common" as const,
    }));
    renderTab({ onUpdateCharacter, cybernetics });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Purity of Flesh" }));
    const acquisitionList = modalScrollContainer("Purity of Flesh Acquisition");
    acquisitionList.scrollTop = 240;
    fireEvent.scroll(acquisitionList);
    await user.click(screen.getByRole("button", { name: "Life-Critical Removals" }));

    const fatalDialog = screen.getByRole("dialog", { name: "Life-Critical Removals" });
    expect(within(fatalDialog).getAllByText(/^Implant \d+$/)).toHaveLength(10);
    expect(within(fatalDialog).getByRole("button", { name: "Back" })).toBeInTheDocument();
    expect(within(fatalDialog).queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    await user.click(within(fatalDialog).getByRole("button", { name: /Implant 2/ }));
    await user.click(within(fatalDialog).getByRole("button", { name: "Back" }));
    expect(modalScrollContainer("Purity of Flesh Acquisition").scrollTop).toBe(240);
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Life-Critical Removals" }));
    const reopenedFatalDialog = screen.getByRole("dialog", { name: "Life-Critical Removals" });
    await user.click(within(reopenedFatalDialog).getByRole("button", { name: /Implant 7/ }));
    await user.click(
      within(reopenedFatalDialog).getByRole("button", { name: "Done (2 selected)" })
    );

    expect(screen.getByText("Wounds Lost:")).toBeInTheDocument();
    expect(screen.queryByText(/Required replacements are recorded/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Permanent Toughness Loss (1d5)" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Permanent Toughness Loss" })).getByRole("button", {
        name: "4",
      })
    );
    await user.click(screen.getByRole("button", { name: "Continue to Reformed Skin" }));
    expect(onUpdateCharacter).not.toHaveBeenCalled();

    const reformedDialog = screen.getByRole("dialog", { name: "Reformed Skin Acquisition" });
    const replacements = within(reformedDialog).getAllByRole("textbox");
    expect(replacements).toHaveLength(2);
    expect(
      within(reformedDialog).getByRole("button", { name: "Apply and add Talent" })
    ).toBeDisabled();
    await user.type(replacements[0], "Respiratory System");
    await user.type(replacements[1], "Heart");
    await user.click(within(reformedDialog).getByRole("button", { name: "Apply and add Talent" }));

    const update = onUpdateCharacter.mock.calls[0][0];
    expect(update.talentsAndTraits.talents).toEqual([
      expect.objectContaining({
        talentId: "purity-of-flesh",
        acquisition: expect.objectContaining({
          purity: expect.objectContaining({ toughnessLoss: 4, woundsLoss: 1 }),
        }),
      }),
      expect.objectContaining({
        talentId: "reformed-skin",
        name: "Reformed Skin (Respiratory System)",
      }),
      expect.objectContaining({
        talentId: "reformed-skin",
        name: "Reformed Skin (Heart)",
      }),
    ]);
    const purityUid = update.talentsAndTraits.talents[0].uid;
    expect(update.talentsAndTraits.talents[1].acquisition.purityTalentEntryUid).toBe(purityUid);
    expect(update.talentsAndTraits.talents[2].acquisition.purityTalentEntryUid).toBe(purityUid);
  }, 15000);

  it("records whether Reformed Skin was caused by Purity or Critical Damage", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    const purity = {
      ...entry("purity-1", "purity-of-flesh", "Purity of Flesh"),
      acquisition: {
        purity: {
          removedCyberneticIds: [],
          qualifyingBionicsRemoved: 4,
          fatePointsGained: 2,
        },
      },
    };
    renderTab({ talents: makeTalents({ talents: [purity] }), onUpdateCharacter });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Reformed Skin" }));
    await user.type(screen.getByPlaceholderText("Enter replacement…"), "Left Arm");
    await user.click(screen.getByRole("button", { name: "Add Reformed Skin" }));
    await user.click(screen.getByRole("button", { name: "Cause of Replacement" }));
    const causePicker = screen.getByRole("dialog", { name: "Cause of Replacement" });
    await user.click(within(causePicker).getByRole("button", { name: "Critical Damage" }));
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: expect.arrayContaining([
            expect.objectContaining({
              talentId: "reformed-skin",
              acquisition: expect.objectContaining({
                reformedSkinPurityReplacement: false,
              }),
            }),
          ]),
        }),
      })
    );
    const added = onUpdateCharacter.mock.calls[0][0].talentsAndTraits.talents[1];
    expect(added.acquisition.purityTalentEntryUid).toBeUndefined();
  }, 15000);

  it("links a Purity-caused Reformed Skin to the single Purity purchase", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    const purity = {
      ...entry("purity-1", "purity-of-flesh", "Purity of Flesh"),
      acquisition: {
        purity: {
          removedCyberneticIds: [],
          qualifyingBionicsRemoved: 4,
          fatePointsGained: 2,
        },
      },
    };
    renderTab({ talents: makeTalents({ talents: [purity] }), onUpdateCharacter });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Reformed Skin" }));
    await user.type(screen.getByPlaceholderText("Enter replacement…"), "Left Arm");
    await user.click(screen.getByRole("button", { name: "Add Reformed Skin" }));
    expect(
      screen.queryByRole("button", { name: "Purity of Flesh Purchase" })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cause of Replacement" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Cause of Replacement" })).getByRole("button", {
        name: "Purity of Flesh",
      })
    );
    expect(
      screen.getByText("All Fate Points gained from Purity of Flesh will be lost.")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    const added = onUpdateCharacter.mock.calls[0][0].talentsAndTraits.talents[1];
    expect(added.acquisition).toEqual(
      expect.objectContaining({
        reformedSkinPurityReplacement: true,
        purityTalentEntryUid: "purity-1",
      })
    );
  });

  it("removes Mechadendrites and archeotech but excludes Mechadendrites from Fate", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    renderTab({
      onUpdateCharacter,
      cybernetics: [
        { id: "arm", referenceId: "cr-bionic-arm", name: "Bionic Arm", craftsmanship: "Common" },
        {
          id: "mech",
          referenceId: "cr-optical-mechadendrite",
          name: "Optical Mechadendrite",
          craftsmanship: "Good",
        },
      ],
      rangedWeapons: [
        { id: "integrated", name: "Built-in Pistol", integrated: true },
        { id: "lasgun", name: "Lasgun" },
      ],
      archeotech: [
        { id: "eye", name: "Ancient Eye", type: "Cybernetic" },
        { id: "blade", name: "Ancient Blade", type: "Integrated Weapon" },
        { id: "relic", name: "Unrelated Relic", type: "Weapon" },
      ],
    });

    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Select Purity of Flesh" }));

    expect(screen.getByText("Fate Points Gained:")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Removed — no Fate")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        cybernetics: [],
        rangedWeapons: [{ id: "lasgun", name: "Lasgun" }],
        archeotech: [{ id: "relic", name: "Unrelated Relic", type: "Weapon" }],
      })
    );
  });

  it("can restore Purity cybernetics and concealed-weapon links when removing", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    const purity = {
      ...entry("purity-1", "purity-of-flesh", "Purity of Flesh"),
      acquisition: {
        purity: {
          removedCyberneticIds: ["cyber-1"],
          removedCybernetics: [
            { id: "cyber-1", name: "Concealed Weapon Bionic", craftsmanship: "Common" as const },
          ],
          removedIntegratedMeleeWeapons: [{ id: "claw", name: "Claw", integrated: true }],
          removedArcheotech: [{ id: "eye", name: "Ancient Eye", type: "Cybernetic" }],
          removedConcealedWeaponLinks: [
            {
              weaponId: "weapon-1",
              weaponType: "ranged" as const,
              cyberneticId: "cyber-1",
              craftsmanship: "Common" as const,
            },
          ],
          qualifyingBionicsRemoved: 1,
          fatePointsGained: 0,
        },
      },
    };
    renderTab({
      talents: makeTalents({ talents: [purity] }),
      onUpdateCharacter,
      meleeWeapons: [{ id: "sword", name: "Sword" }],
      archeotech: [{ id: "relic", name: "Unrelated Relic", type: "Weapon" }],
      rangedWeapons: [{ id: "weapon-1", name: "Autopistol" }],
    });

    await user.click(screen.getAllByRole("button", { name: "Remove Purity of Flesh" })[0]);
    const manageDialog = screen.getByRole("dialog", { name: "Manage Talent" });
    expect(within(manageDialog).getByRole("button", { name: "Remove Talent" })).toBeInTheDocument();
    expect(within(manageDialog).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    await user.click(
      within(manageDialog).getByRole("button", { name: "Remove and restore recorded changes" })
    );

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        cybernetics: [expect.objectContaining({ id: "cyber-1" })],
        rangedWeapons: [
          expect.objectContaining({
            id: "weapon-1",
            concealedBionic: { cyberneticId: "cyber-1", craftsmanship: "Common" },
          }),
        ],
        meleeWeapons: [
          expect.objectContaining({ id: "sword" }),
          expect.objectContaining({ id: "claw", integrated: true }),
        ],
        archeotech: [
          expect.objectContaining({ id: "relic" }),
          expect.objectContaining({ id: "eye", type: "Cybernetic" }),
        ],
        talentsAndTraits: expect.objectContaining({ talents: [] }),
      })
    );
  });

  it("removes Purity of Flesh without restoring recorded changes from the same pop-up", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn().mockResolvedValue(true);
    renderTab({
      talents: makeTalents({ talents: [purityWithRecordedCybernetic()] }),
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Remove Purity of Flesh" })[0]);
    await user.click(
      within(screen.getByRole("dialog", { name: "Manage Talent" })).getByRole("button", {
        name: "Remove Talent",
      })
    );

    await waitFor(() => expect(onUpdateCharacter).toHaveBeenCalledOnce());
    const saved = onUpdateCharacter.mock.calls[0][0];
    expect(saved.talentsAndTraits.talents).toEqual([]);
    expect(saved.cybernetics ?? []).toEqual([]);
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Manage Talent" })).not.toBeInTheDocument()
    );
  });

  it("keeps the Purity of Flesh pop-up open when its removal is refused", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn().mockResolvedValue(false);
    renderTab({
      talents: makeTalents({ talents: [purityWithRecordedCybernetic()] }),
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Remove Purity of Flesh" })[0]);
    await user.click(
      within(screen.getByRole("dialog", { name: "Manage Talent" })).getByRole("button", {
        name: "Remove and restore recorded changes",
      })
    );

    await waitFor(() => expect(onUpdateCharacter).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog", { name: "Manage Talent" })).toBeInTheDocument();
    expect(screen.getAllByText("Purity of Flesh").length).toBeGreaterThan(0);
  });

  it("keeps the removal pop-up open when removing an ordinary Talent is refused", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn().mockResolvedValue(false);
    renderTab({
      talents: makeTalents({ talents: [entry("s1", "sound-constitution", "Sound Constitution")] }),
      onUpdateCharacter,
    });

    await user.click(screen.getAllByRole("button", { name: "Remove Sound Constitution (1)" })[0]);
    await user.click(
      within(screen.getByRole("dialog", { name: "Remove Talent" })).getByRole("button", {
        name: "Remove",
      })
    );

    await waitFor(() => expect(onUpdateCharacter).toHaveBeenCalledOnce());
    expect(screen.getByRole("dialog", { name: "Remove Talent" })).toBeInTheDocument();
  });

  it("shows automatically granted Talents as read-only with their source", () => {
    const talents = makeTalents({ talents: [entry("pw", "the-power-within", "The Power Within")] });
    renderTab({ talents });
    openAllEntryCards();
    expect(screen.getAllByText("Resistance (Psychic Powers)").length).toBeGreaterThan(0);
    expect(screen.getAllByText("The Power Within (Talent)").length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("button", { name: "Remove Resistance (Psychic Powers)" })
    ).not.toBeInTheDocument();
    for (const grantedText of screen.getAllByText("The Power Within (Talent)")) {
      const cardContent = grantedText.parentElement?.parentElement?.parentElement;
      const sourceChip = within(cardContent!).getByText("CR");
      expect(
        sourceChip.compareDocumentPosition(grantedText) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    }
  });

  it("aggregates ranked purchases and removes one only after confirmation", async () => {
    const user = userEvent.setup();
    const talents = makeTalents({
      talents: [
        entry("s1", "sound-constitution", "Sound Constitution"),
        entry("s2", "sound-constitution", "Sound Constitution"),
        entry("s3", "sound-constitution", "Sound Constitution"),
      ],
    });
    const { onUpdateTalents } = renderTab({ talents });
    expect(screen.getAllByText("Sound Constitution (3)").length).toBeGreaterThan(0);
    await user.click(screen.getAllByRole("button", { name: "Remove Sound Constitution (3)" })[0]);
    expect(onUpdateTalents).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onUpdateTalents).not.toHaveBeenCalled();
    await user.click(screen.getAllByRole("button", { name: "Remove Sound Constitution (3)" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onUpdateTalents.mock.calls[0][0].talents).toHaveLength(2);
  });

  it("groups multiple choices and removes only the chosen child", async () => {
    const user = userEvent.setup();
    const talents = makeTalents({
      talents: [
        entry("r1", "resistance", "Resistance (Fear)", "Fear"),
        entry("r2", "resistance", "Resistance (Cold)", "Cold"),
      ],
    });
    const { onUpdateTalents } = renderTab({ talents });
    await user.click(screen.getAllByRole("button", { name: "Expand Resistance details" })[0]);
    expect(screen.getByText("Resistance (Fear)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove Resistance (Fear)" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onUpdateTalents.mock.calls[0][0].talents).toEqual([talents.talents[1]]);
  });

  it("shows Psychic purchase ownership and warns before removing a linked purchase", async () => {
    const user = userEvent.setup();
    const talents = makeTalents({
      talents: [
        entry("p1", "minor-psychic-power", "Minor Psychic Power"),
        entry("p2", "minor-psychic-power", "Minor Psychic Power"),
      ],
    });
    const psychic: PsychicBlock = {
      ...emptyPsychic,
      minorPowers: [{ id: "power-1", name: "Power", known: true, talentEntryUid: "p1" }],
    };
    const { unmount } = render(
      <TalentsTab
        talents={talents}
        psychic={psychic}
        editable
        onUpdateCharacter={async () => true}
      />
    );
    openAllEntryCards();
    expect(screen.getAllByText("Owned: 2").length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("button", { name: "Remove Minor Psychic Power" }).length
    ).toBeGreaterThan(0);
    unmount();
    render(
      <TalentsTab
        talents={makeTalents({ talents: [talents.talents[0]] })}
        psychic={psychic}
        editable
        onUpdateCharacter={async () => true}
      />
    );
    openAllEntryCards();
    expect(screen.getAllByText("Owned: 1").length).toBeGreaterThan(0);
    expect(
      screen.queryByText(
        "This Talent cannot be removed until its linked Psychic powers are removed."
      )
    ).not.toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Remove Minor Psychic Power" })[0]);
    const blockedDialog = screen.getByRole("dialog", { name: "Cannot Remove Talent" });
    expect(blockedDialog).toBeInTheDocument();
    expect(
      screen.getByText("This Talent cannot be removed until its linked Psychic powers are removed.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
    expect(within(blockedDialog).getByText("Close")).toBeInTheDocument();
  });

  it("warns when removing a Psy Rating Talent with linked powers", async () => {
    const user = userEvent.setup();
    const psyRating = entry("psy-3", "psy-rating-3", "Psy Rating 3");
    const psychic: PsychicBlock = {
      ...emptyPsychic,
      majorPowers: [
        {
          id: "power-1",
          name: "Power",
          known: true,
          psyRatingTalentEntryUid: psyRating.uid,
        },
      ],
    };

    render(
      <TalentsTab
        talents={makeTalents({ talents: [psyRating] })}
        psychic={psychic}
        editable
        onUpdateCharacter={async () => true}
      />
    );

    expect(
      screen.queryByText(
        "This Talent cannot be removed until its linked Psychic powers are removed."
      )
    ).not.toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Remove Psy Rating 3" })[0]);
    expect(screen.getByRole("dialog", { name: "Cannot Remove Talent" })).toBeInTheDocument();
    expect(
      screen.getByText("This Talent cannot be removed until its linked Psychic powers are removed.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
  });

  it("shows Psychic purchase ownership in the Talent picker", async () => {
    const user = userEvent.setup();
    const talents = makeTalents({
      talents: [
        entry("p1", "minor-psychic-power", "Minor Psychic Power"),
        entry("p2", "minor-psychic-power", "Minor Psychic Power"),
      ],
    });
    renderTab({ talents });
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Add Talent" });
    const card = openPickerCard(dialog, "Minor Psychic Power");
    expect(within(card).getByText("Owned: 2")).toBeInTheDocument();
  });

  it("allows an unused Psychic purchase to be removed with confirmation", async () => {
    const user = userEvent.setup();
    const talents = makeTalents({
      talents: [entry("p1", "minor-psychic-power", "Minor Psychic Power")],
    });
    const { onUpdateTalents } = renderTab({ talents });
    await user.click(screen.getAllByRole("button", { name: "Remove Minor Psychic Power" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onUpdateTalents.mock.calls[0][0].talents).toHaveLength(0);
  });

  it("confirms Faith Talent removal and preserves read-only display", async () => {
    const user = userEvent.setup();
    const faith = entry("f1", "faith-talent", "Faith Talent");
    const { onUpdateTalents } = renderTab({ talents: makeTalents({ talents: [faith] }) });
    await user.click(screen.getAllByRole("button", { name: "Remove Faith Talent" })[0]);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onUpdateTalents.mock.calls[0][0].talents).toHaveLength(0);

    cleanup();
    renderTab({ editable: false, talents: makeTalents({ talents: [faith] }) });
    expect(screen.getAllByText("Faith Talent").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Remove Faith Talent" })).not.toBeInTheDocument();
  });
});

describe("TalentsTab floating button", () => {
  const originalMatchMedia = window.matchMedia;
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it("floats one button on a phone, from the open group, and none from the wide columns", () => {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      }) as MediaQueryList;
    const { container } = render(
      <FloatingSpot>
        <TalentsTab
          talents={makeTalents()}
          psychic={emptyPsychic}
          editable
          onUpdateCharacter={async () => true}
        />
      </FloatingSpot>
    );

    const spot = container.lastElementChild as HTMLElement;
    expect(within(spot).getAllByRole("button")).toHaveLength(1);
  });
});
