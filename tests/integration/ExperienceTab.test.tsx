import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { ExperienceTab } from "../../src/pages/CharacterSheet/ExperienceTab";
import { createEmptyCharacterData } from "../../src/utils/characterFactory";
import { swipeLeft } from "../utils/swipe";
import type { Character } from "../../src/types/Character";
import { colourGlowPulseRgb, colourMetadataLabelText } from "../../src/ui/styles/colourTokens";
import {
  uiCardTitle,
  uiDividerSection,
  uiLabelValueGrid,
  uiRoundedDividedEntry,
  uiSplitRow,
  uiSplitRowTop,
  uiStackField,
  uiStackList,
  uiTwoColumnGrid,
} from "../../src/ui/styles/editableStyles";
import { uiWidthMedium } from "../../src/ui/styles/widthStyles";

const mockUseXpHistory = vi.hoisted(() => vi.fn(() => ({ entries: [], error: null })));

vi.mock("../../src/hooks/useXpHistory", () => ({ useXpHistory: mockUseXpHistory }));

function makeCharacter(overrides: Partial<Character> = {}): Character {
  const data = createEmptyCharacterData({ campaignId: "campaign", recoveryCode: "recovery" });
  const character: Character = {
    ...data,
    id: "character",
    header: {
      ...data.header,
      career: "Guardsman",
      rank: "Scout",
      careerPath: "Scout",
    },
    characteristics: {
      ...data.characteristics,
      ws: {
        base: 30,
        advances: 1,
        advancePurchases: {
          simple: { cost: 100, careerId: "guardsman", purchasedAtRankId: "scout" },
        },
      },
    },
    skills: [
      {
        id: "awareness",
        name: "Awareness",
        characteristic: "per",
        level: "+10",
        category: "General",
        advanced: false,
        source: "CR",
        xpPurchases: {
          trained: { cost: 100, careerId: "guardsman", sourceRankId: "conscript" },
          "+10": { cost: 100, careerId: "guardsman", sourceRankId: "scout" },
        },
      },
    ],
    talentsAndTraits: {
      ...data.talentsAndTraits,
      talents: [
        {
          uid: "sound",
          talentId: "sound-constitution",
          name: "Sound Constitution",
          xpPurchase: { cost: 100, careerId: "guardsman", sourceRankId: "conscript" },
        },
      ],
      traits: [
        {
          uid: "manual",
          talentId: "chem-geld",
          name: "Off-career Trait",
          xpPurchase: { cost: 50, careerId: "guardsman", purchasedAtRankId: "scout" },
        },
      ],
    },
    weaponTraining: {
      trained: ["basic-las"],
      xpPurchases: {
        "basic-las": { cost: 100, careerId: "guardsman", sourceRankId: "conscript" },
      },
      exoticWeapons: [],
    },
    experience: { total: 1_000, spent: 550, ranks: [] },
  };
  return { ...character, ...overrides };
}

function renderTab(props: Partial<React.ComponentProps<typeof ExperienceTab>> = {}) {
  const onUpdate = vi.fn().mockResolvedValue(true);
  const onAdjustXp = vi.fn().mockResolvedValue(true);
  const onUpdateCharacter = vi.fn().mockResolvedValue(true);
  render(
    <ExperienceTab
      campaignId="campaign"
      character={makeCharacter()}
      isDM
      editable
      onUpdate={onUpdate}
      onAdjustXp={onAdjustXp}
      onUpdateCharacter={onUpdateCharacter}
      {...props}
    />
  );
  return { onUpdate, onAdjustXp, onUpdateCharacter };
}

describe("ExperienceTab named Career Rank ledger", () => {
  it("shows the Total, Spent, and Remaining XP summary", () => {
    renderTab();
    expect(screen.getByText("Total XP").closest("section")).toHaveClass(
      "grid",
      "gap-3",
      "grid-cols-3"
    );
    expect(screen.getByText("Remaining XP")).toHaveClass(
      "w-full",
      "text-center",
      "whitespace-nowrap",
      "text-[10px]"
    );
    expect(screen.getByText("450")).toHaveClass("w-full", "text-center");
    expect(screen.getByText("1000")).toBeInTheDocument();
    expect(screen.getByText("550")).toBeInTheDocument();
    expect(screen.getByText("450")).toBeInTheDocument();
  });

  it("shows the read-only XP history beneath the summary", () => {
    mockUseXpHistory.mockReturnValueOnce({
      entries: [
        {
          id: "entry-1",
          amountXp: 200,
          balanceXp: 1_200,
          reason: "Recovered the relic",
          source: "session-award",
          actorUid: "dm-1",
          actorName: "Morgan",
          actorRole: "dm",
          createdAt: new Date("2026-10-01T18:30:00.000Z"),
        },
      ],
      error: null,
    } as never);

    renderTab();

    const history = screen.getByText("XP History").closest("section")!;
    expect(within(history).getByText("+200 XP")).toBeInTheDocument();
    expect(within(history).getByText("Recovered the relic")).toBeInTheDocument();
    expect(within(history).getByText(/Morgan/)).toBeInTheDocument();
    expect(within(history).getByText("1200 XP")).toBeInTheDocument();
  });

  it("shows when an XP history entry was made on a 24-hour clock", () => {
    mockUseXpHistory.mockReturnValueOnce({
      entries: [
        {
          id: "entry-1",
          amountXp: 200,
          balanceXp: 1_200,
          reason: "Recovered the relic",
          source: "session-award",
          actorUid: "dm-1",
          actorName: "Morgan",
          actorRole: "dm",
          createdAt: new Date(2026, 9, 1, 20, 20),
        },
      ],
      error: null,
    } as never);

    renderTab();

    const history = screen.getByText("XP History").closest("section")!;
    const when = within(history).getByText(/Morgan/);
    expect(when).toHaveTextContent("20:20");
    expect(when.textContent).not.toMatch(/\b[ap]m\b/i);
  });

  it("lays an XP history row out as two sides at every width", () => {
    mockUseXpHistory.mockReturnValueOnce({
      entries: [
        {
          id: "entry-1",
          amountXp: 200,
          balanceXp: 1_200,
          reason: "Recovered the relic",
          source: "session-award",
          actorUid: "dm-1",
          actorName: "Morgan",
          actorRole: "dm",
          createdAt: new Date("2026-10-01T18:30:00.000Z"),
        },
      ],
      error: null,
    } as never);

    renderTab();

    const row = screen.getByText("+200 XP").closest("article")!;
    expect(row).toHaveClass(...uiSplitRowTop.split(" "));
    expect(row.className).not.toMatch(/grid|sm:/);
    expect(row).toHaveClass(...uiRoundedDividedEntry.split(" "));
    expect(row).not.toHaveClass("border", "rounded-lg");
    expect(row.parentElement).toHaveClass("gap-1.5", "lg:gap-2", "!mt-section-gap");
    const left = screen.getByText("+200 XP").parentElement!;
    expect(left).toHaveClass("min-w-0", ...uiStackField.split(" "));
    expect(left).toContainElement(screen.getByText("Recovered the relic"));
    expect(left).toContainElement(screen.getByText(/Morgan/));
    const right = screen.getByText("1200 XP").parentElement!;
    expect(right).toHaveClass("shrink-0", "text-right");
    expect(right.parentElement).toBe(row);
  });

  it("puts Current Rank and Next Rank at opposite ends of one row at every width", () => {
    renderTab();

    const row = screen.getByText("Current Rank").parentElement!.parentElement!;
    expect(row).toHaveClass(...uiSplitRow.split(" "));
    expect(row.className).not.toMatch(/flex-col|sm:/);
    expect(screen.getByText("Next Rank unlocks at").parentElement).toHaveClass("text-right");
    expect(screen.getByText("Next Rank unlocks at").parentElement).not.toHaveClass("sm:text-right");
  });

  it("renders every reached named rank and marks the current card", async () => {
    const user = userEvent.setup();
    renderTab();
    for (const rank of ["Conscript", "Guard", "Armsman", "Sergeant", "Veteran", "Scout"]) {
      expect(screen.getByRole("article", { name: `${rank} Rank Card` })).toBeInTheDocument();
    }
    expect(
      within(screen.getByRole("article", { name: "Scout Rank Card" })).getByText("Current")
    ).toHaveClass("border-emerald-500/50", "text-emerald-300");
    expect(
      within(screen.getByRole("article", { name: "Conscript Rank Card" })).getByText("0–499 XP")
    ).toHaveClass("border-amber-500/50", "text-amber-300");
    expect(
      within(screen.getByRole("article", { name: "Conscript Rank Card" })).getByText("Rank 1")
    ).toHaveClass("border-fuchsia-500/50", "text-fuchsia-300");
    expect(
      screen.getAllByRole("article").map((article) => article.getAttribute("aria-label"))
    ).toEqual([
      "Scout Rank Card",
      "Veteran Rank Card",
      "Sergeant Rank Card",
      "Armsman Rank Card",
      "Guard Rank Card",
      "Conscript Rank Card",
    ]);
    expect(screen.getByRole("button", { name: "Expand Scout Rank Card details" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(
      screen.getByRole("button", { name: "Expand Veteran Rank Card details" })
    ).toHaveAttribute("aria-expanded", "false");
    await user.click(screen.getByRole("button", { name: "Expand Scout Rank Card details" }));
    const scoutTitle = within(screen.getByRole("article", { name: "Scout Rank Card" })).getByRole(
      "heading",
      { name: "Scout" }
    );
    expect(scoutTitle).toHaveClass("text-slate-200", "font-medium");
    expect(scoutTitle).not.toHaveClass("text-red-500");
    expect(
      within(screen.getByRole("article", { name: "Scout Rank Card" })).getAllByRole("heading", {
        name: "Career Purchases from This Rank",
      })[0]
    ).toHaveClass("border-l-2", "text-red-500");
  });

  it("displays the selected Alternate Rank in progression and the Rank ledger", () => {
    const current = makeCharacter();
    renderTab({
      character: {
        ...current,
        header: {
          ...current.header,
          career: "Cleric",
          rank: "Preacher",
          careerPath: undefined,
        },
        experience: {
          total: 2_000,
          spent: 2_000,
          ranks: [],
          alternateRanks: [
            {
              alternateRankId: "black-priest-of-maccabeus",
              replacedRankId: "preacher",
              takenAtTier: 4,
            },
          ],
        },
      },
    });

    const progression = screen.getByText("Rank Progression").closest("section")!;
    expect(within(progression).getByText("Black Priest of Maccabeus")).toBeInTheDocument();
    expect(
      screen.getByRole("article", { name: "Black Priest of Maccabeus Rank Card" })
    ).toBeInTheDocument();
  });

  it("keeps every rank card collapsed when the character ranks up", () => {
    const onUpdate = vi.fn().mockResolvedValue(true);
    const onUpdateCharacter = vi.fn().mockResolvedValue(true);
    const scoutCharacter = makeCharacter();
    const veteranCharacter = makeCharacter({
      header: { ...scoutCharacter.header, rank: "Veteran", careerPath: undefined },
    });
    const { rerender } = render(
      <ExperienceTab
        campaignId="campaign"
        character={veteranCharacter}
        isDM
        editable
        onUpdate={onUpdate}
        onAdjustXp={vi.fn().mockResolvedValue(true)}
        onUpdateCharacter={onUpdateCharacter}
      />
    );

    rerender(
      <ExperienceTab
        campaignId="campaign"
        character={scoutCharacter}
        isDM
        editable
        onUpdate={onUpdate}
        onAdjustXp={vi.fn().mockResolvedValue(true)}
        onUpdateCharacter={onUpdateCharacter}
      />
    );

    expect(screen.getByRole("button", { name: "Expand Scout Rank Card details" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(
      screen.getByRole("button", { name: "Expand Veteran Rank Card details" })
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("shows career purchases when a previous Rank Card is expanded", async () => {
    const user = userEvent.setup();
    renderTab();
    const conscript = within(screen.getByRole("article", { name: "Conscript Rank Card" }));
    expect(conscript.queryByText("Awareness — Trained")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Expand Conscript Rank Card details" }));
    expect(conscript.getAllByText("Career Purchases from This Rank").length).toBeGreaterThan(0);
    const careerPanel = within(conscript.getByRole("tabpanel", { name: "Career Purchases" }));
    expect(careerPanel.getByText("Skills").closest(".text-slate-200")).not.toBeNull();
    expect(careerPanel.getByText("Talents").closest(".text-slate-200")).not.toBeNull();
    expect(careerPanel.getByText("Weapon Training").closest(".text-slate-200")).not.toBeNull();
    expect(careerPanel.getByText("Skills")).toHaveClass("font-medium");
    expect(careerPanel.queryByText("Awareness — Trained")).not.toBeInTheDocument();
    await user.click(careerPanel.getByRole("button", { name: "Expand Skills details" }));
    await user.click(careerPanel.getByRole("button", { name: "Expand Talents details" }));
    await user.click(careerPanel.getByRole("button", { name: "Expand Weapon Training details" }));
    expect(careerPanel.getByText("Awareness — Trained")).toBeInTheDocument();
    expect(careerPanel.getByText("Basic Weapon Training (Las)")).toBeInTheDocument();
    expect(careerPanel.getByText("Sound Constitution")).toBeInTheDocument();
    expect(
      careerPanel.queryByRole("button", { name: /Characteristics details/ })
    ).not.toBeInTheDocument();
    expect(careerPanel.getByText("300 XP")).toBeInTheDocument();
  });

  it("switches between the mobile Rank purchase panels without equal-height side cards", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getByRole("button", { name: "Expand Scout Rank Card details" }));
    const scout = within(screen.getByRole("article", { name: "Scout Rank Card" }));
    const mobileTabs = within(
      scout.getByRole("tablist", { name: "Scout Rank purchase categories" })
    );
    expect(mobileTabs.getByRole("tab", { name: "Career Purchases" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await user.click(mobileTabs.getByRole("tab", { name: "Additional XP" }));
    expect(mobileTabs.getByRole("tab", { name: "Additional XP" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    const additionalPanel = within(scout.getByRole("tabpanel", { name: "Additional XP" }));
    expect(additionalPanel.getByText("Additional XP Spent").closest("section")).toHaveClass(
      "min-h-[45vh]",
      "lg:min-h-0"
    );
    expect(additionalPanel.getByText("Weapon Skill — Simple Advance")).toBeInTheDocument();
    expect(additionalPanel.getByText("Off-career Trait")).toBeInTheDocument();
    expect(scout.getAllByText("Additional XP Spent").length).toBeGreaterThan(0);
  });

  it("has no freeform Purchased Advances editor or generic Rank picker", () => {
    renderTab();
    expect(screen.queryByText("Purchased Advances")).not.toBeInTheDocument();
    expect(screen.queryByText("Add Advance")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("e.g. +10 Weapon Skill")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Rank 1/ })).not.toBeInTheDocument();
  });

  it("lets the DM add XP without changing Spent XP", async () => {
    const user = userEvent.setup();
    const { onAdjustXp } = renderTab();
    await user.click(screen.getByRole("button", { name: "Add XP" }));
    const dialog = within(screen.getByRole("dialog", { name: "Add XP" }));
    await user.type(dialog.getByRole("textbox", { name: "Add XP amount" }), "200");
    await user.type(dialog.getByRole("textbox", { name: "Add XP reason" }), "Session award");
    await user.click(dialog.getByRole("button", { name: "Confirm Add XP" }));
    expect(onAdjustXp).toHaveBeenLastCalledWith(200, "Session award");
  });

  it("lets the DM remove accidentally awarded XP from Total", async () => {
    const user = userEvent.setup();
    const { onAdjustXp } = renderTab();
    await user.click(screen.getByRole("button", { name: "Remove XP" }));
    const dialog = within(screen.getByRole("dialog", { name: "Remove XP" }));
    await user.type(dialog.getByRole("textbox", { name: "Remove XP amount" }), "100");
    await user.type(dialog.getByRole("textbox", { name: "Remove XP reason" }), "Accidental award");
    await user.click(dialog.getByRole("button", { name: "Confirm Remove XP" }));
    expect(onAdjustXp).toHaveBeenLastCalledWith(-100, "Accidental award");
  });

  it("blocks Rank Up until the next Spent XP threshold", () => {
    renderTab();
    expect(screen.getByRole("button", { name: "Rank Up" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Rank Up" })).not.toHaveClass("animate-psy-pulse");
    expect(screen.getByText("7450 more Spent XP is required.")).toBeInTheDocument();
    expect(screen.getByText("7450 more Spent XP is required.")).not.toHaveClass("text-amber-300");
  });

  it("highlights the available Rank Up message in global yellow", () => {
    const current = makeCharacter();
    renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Guard", careerPath: undefined },
        experience: { total: 1_500, spent: 1_000, ranks: [] },
      },
    });
    expect(
      screen.getByText(
        "The required Spent XP has been reached. The DM can now confirm one Rank Up."
      )
    ).toHaveClass("text-amber-300");
  });

  it("pulses the Rank Up button in red only while a Rank Up is available", () => {
    const current = makeCharacter();
    renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Guard", careerPath: undefined },
        experience: { total: 1_500, spent: 1_000, ranks: [] },
      },
    });

    const rankUp = screen.getByRole("button", { name: "Rank Up" });
    expect(rankUp).toBeEnabled();
    expect(rankUp).toHaveClass("animate-psy-pulse");
    expect(rankUp.style.getPropertyValue("--glow-lo")).toContain(
      `rgba(${colourGlowPulseRgb.red},1)`
    );
    expect(rankUp.style.getPropertyValue("--glow-hi")).toContain(
      `rgba(${colourGlowPulseRgb.red},1)`
    );
  });

  it("puts Rank Up on its own full-width line under the shared divider", () => {
    renderTab();

    const addXp = screen.getByRole("button", { name: "Add XP" });
    const removeXp = screen.getByRole("button", { name: "Remove XP" });
    const rankUp = screen.getByRole("button", { name: "Rank Up" });

    expect(addXp.parentElement).toHaveClass(...uiTwoColumnGrid.split(" "));
    expect(removeXp.parentElement).toBe(addXp.parentElement);
    expect(rankUp.parentElement).not.toBe(addXp.parentElement);
    expect(rankUp).toHaveClass("w-full");
    expect(rankUp.parentElement).toHaveClass(...uiDividerSection.split(" "));
    expect(addXp.parentElement?.parentElement).toHaveClass(
      ...uiDividerSection.split(" "),
      ...uiStackList.split(" ")
    );
    expect(addXp.parentElement?.parentElement).toBe(rankUp.parentElement?.parentElement);
  });

  it("draws Confirm Rank Up as the shared form pop-up, with its buttons in the footer", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Veteran", careerPath: undefined },
        experience: { total: 7_000, spent: 6_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const element = screen.getByRole("dialog", { name: "Confirm Rank Up" });
    const dialog = within(element);

    expect(element).toHaveClass(uiWidthMedium);
    const form = element.querySelector("form")!;
    const confirm = dialog.getByRole("button", { name: "Confirm Rank Up" });
    expect(confirm.closest("form")).toBeNull();
    expect(confirm).toHaveAttribute("form", form.id);
    expect(dialog.getByRole("button", { name: "Cancel" }).closest("form")).toBeNull();
    expect(form).toContainElement(dialog.getByRole("button", { name: "Scout" }));
    expect(dialog.queryByText("Required")).not.toBeInTheDocument();
  });

  it("only picks a choice when Enter is pressed on it, and confirms from the Confirm button", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    const { onUpdateCharacter } = renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Veteran", careerPath: undefined },
        experience: { total: 7_000, spent: 6_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));

    // Picking Scout also offers a "Scout" rank type button, so the branch button is held here.
    const branch = dialog.getByRole("button", { name: "Scout" });
    branch.focus();
    await user.keyboard("{Enter}");
    expect(branch).toHaveAttribute("aria-pressed", "true");
    expect(onUpdateCharacter).not.toHaveBeenCalled();

    dialog.getByRole("button", { name: "Confirm Rank Up" }).focus();
    await user.keyboard("{Enter}");
    expect(onUpdateCharacter).toHaveBeenCalledOnce();
  });

  it("requires a valid branch choice and confirms exactly one Rank Up", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    const { onUpdateCharacter } = renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Veteran", careerPath: undefined },
        experience: { total: 7_000, spent: 6_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    expect(dialog.getByText("Current Rank")).toHaveClass("text-sky-300/85");
    expect(dialog.getByText("Choose the next Career path")).toHaveClass("text-sky-300/85");
    expect(dialog.getByRole("button", { name: "Assault Veteran" })).toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "Lieutenant" })).toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "Scout" })).toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "Confirm Rank Up" })).toBeDisabled();

    await user.click(dialog.getByRole("button", { name: "Scout" }));
    await user.click(dialog.getByRole("button", { name: "Confirm Rank Up" }));
    expect(onUpdateCharacter).toHaveBeenCalledOnce();
    expect(onUpdateCharacter).toHaveBeenLastCalledWith({
      experience: expect.objectContaining({ total: 7_000, spent: 6_000 }),
      header: expect.objectContaining({ rank: "Scout", careerPath: "Scout" }),
    });
  });

  it("opens the Rank Type picker only after its Career path is chosen", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    renderTab({
      character: {
        ...current,
        header: { ...current.header, career: "Cleric", rank: "Cleric", careerPath: undefined },
        experience: { total: 10_000, spent: 10_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    expect(dialog.queryByText("Rank type")).not.toBeInTheDocument();

    await user.click(dialog.getByRole("button", { name: "Exorcist" }));
    const rankTypePicker = within(screen.getByRole("dialog", { name: "Choose Rank Type" }));
    expect(rankTypePicker.getByText("Exorcist")).toBeInTheDocument();
    expect(rankTypePicker.getByText("Black Priest of Maccabeus")).toBeInTheDocument();
    expect(rankTypePicker.getByText("Legate Investigator")).toBeInTheDocument();
  });

  it("records Black Priest as the replacement while retaining Preacher for progression", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    const { onUpdateCharacter } = renderTab({
      character: {
        ...current,
        header: { ...current.header, career: "Cleric", rank: "Priest", careerPath: undefined },
        experience: { total: 2_000, spent: 2_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const rankTypePicker = within(screen.getByRole("dialog", { name: "Choose Rank Type" }));
    await user.click(rankTypePicker.getByText("Black Priest of Maccabeus"));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    await user.click(dialog.getByRole("button", { name: "Confirm Rank Up" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      experience: expect.objectContaining({
        alternateRanks: [
          {
            alternateRankId: "black-priest-of-maccabeus",
            replacedRankId: "preacher",
            takenAtTier: 4,
          },
        ],
      }),
      header: expect.objectContaining({ rank: "Preacher" }),
    });
  });

  it("offers Templar Calix only on the Savant Militant path and grants the chosen force weapon", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    const { onUpdateCharacter } = renderTab({
      character: {
        ...current,
        header: {
          ...current.header,
          career: "Imperial Psyker",
          rank: "Aspirant",
          careerPath: undefined,
        },
        meleeWeapons: [{ id: "knife", name: "Knife" }],
        experience: { total: 2_000, spent: 2_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));

    await user.click(dialog.getByRole("button", { name: "Scholar Materium" }));
    expect(
      dialog.queryByRole("button", { name: "Templar Calix of the Scholastia Psykana" })
    ).not.toBeInTheDocument();

    await user.click(dialog.getByRole("button", { name: "Savant Militant" }));
    const rankTypeButton = dialog
      .getAllByRole("button", { name: "Savant Militant" })
      .find((button) => button.getAttribute("aria-haspopup") === "dialog");
    expect(rankTypeButton).toBeDefined();
    await user.click(rankTypeButton!);
    const rankTypePicker = within(screen.getByRole("dialog", { name: "Choose Rank Type" }));
    await user.click(
      rankTypePicker.getByRole("button", { name: "Templar Calix of the Scholastia Psykana" })
    );
    expect(dialog.getByRole("button", { name: "Confirm Rank Up" })).toBeDisabled();
    await user.click(dialog.getByRole("button", { name: "Force Staff" }));
    await user.click(dialog.getByRole("button", { name: "Confirm Rank Up" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      experience: expect.objectContaining({
        alternateRanks: [
          {
            alternateRankId: "templar-calix",
            replacedRankId: "savant-militant",
            takenAtTier: 4,
            grantSelections: { "force-weapon": "ih-force-staff" },
          },
        ],
      }),
      meleeWeapons: [
        expect.objectContaining({ id: "knife", name: "Knife" }),
        expect.objectContaining({
          referenceId: "ih-force-staff",
          name: "Force Staff",
          craftsmanship: "Common",
        }),
      ],
      header: expect.objectContaining({
        rank: "Savant Militant",
        careerPath: "Savant Militant",
      }),
    });
  });

  it("adds both Legate Investigator items when that Alternate Rank is taken", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    const { onUpdateCharacter } = renderTab({
      character: {
        ...current,
        header: {
          ...current.header,
          career: "Arbitrator",
          rank: "Regulator",
          careerPath: undefined,
        },
        gear: [{ id: "existing", name: "Chrono", source: "CR" }],
        experience: { total: 2_000, spent: 2_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    await user.click(dialog.getByRole("button", { name: "Legate Investigator" }));
    await user.click(dialog.getByRole("button", { name: "Confirm Rank Up" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      experience: expect.objectContaining({
        alternateRanks: [
          {
            alternateRankId: "legate-investigator",
            replacedRankId: "investigator",
            takenAtTier: 4,
          },
        ],
      }),
      gear: [
        expect.objectContaining({ id: "existing", name: "Chrono" }),
        expect.objectContaining({
          name: "Legature",
          grantedByTalentName: "Legate Investigator",
          grantedByType: "Alternate Rank",
        }),
        expect.objectContaining({
          name: "Sigil of Question",
          grantedByTalentName: "Legate Investigator",
          grantedByType: "Alternate Rank",
        }),
      ],
      header: expect.objectContaining({ rank: "Investigator" }),
    });
  });

  it("grants the Bloodsworn Charter when Malfian Bloodsworn is taken", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    const { onUpdateCharacter } = renderTab({
      character: {
        ...current,
        header: {
          ...current.header,
          career: "Guardsman",
          rank: "Sergeant",
          careerPath: undefined,
        },
        experience: { total: 3_000, spent: 3_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    await user.click(dialog.getByRole("button", { name: "Veteran" }));
    const rankTypePicker = within(screen.getByRole("dialog", { name: "Choose Rank Type" }));
    await user.click(rankTypePicker.getByRole("button", { name: "Malfian Bloodsworn" }));
    await user.click(dialog.getByRole("button", { name: "Confirm Rank Up" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      experience: expect.objectContaining({
        alternateRanks: [
          {
            alternateRankId: "malfian-bloodsworn",
            replacedRankId: "veteran",
            takenAtTier: 5,
          },
        ],
      }),
      talentsAndTraits: expect.objectContaining({
        eliteAdvances: [
          expect.objectContaining({
            eliteAdvanceId: "bloodsworn-charter",
            name: "Bloodsworn Charter",
            grantedByAlternateRankId: "malfian-bloodsworn",
          }),
        ],
      }),
      header: expect.objectContaining({ rank: "Veteran" }),
    });
  });

  it("keeps the Rank Up dialog open when the atomic save fails", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    const onUpdateCharacter = vi.fn().mockResolvedValue(false);
    renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Veteran", careerPath: undefined },
        experience: { total: 7_000, spent: 6_000, ranks: [] },
      },
      onUpdateCharacter,
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    await user.click(dialog.getByRole("button", { name: "Scout" }));
    await user.click(dialog.getByRole("button", { name: "Confirm Rank Up" }));

    await waitFor(() =>
      expect(dialog.getByRole("button", { name: "Confirm Rank Up" })).toBeEnabled()
    );
    expect(screen.getByRole("dialog", { name: "Confirm Rank Up" })).toBeInTheDocument();
    expect(onUpdateCharacter).toHaveBeenCalledOnce();
  });

  it("offers only the Rank Up XP Spend action in the final rank-up review", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    const { onUpdate, onUpdateCharacter } = renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Guard", careerPath: undefined },
        experience: { total: 1_500, spent: 1_000, ranks: [] },
      },
    });
    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    expect(dialog.queryByText("Total")).not.toBeInTheDocument();
    expect(dialog.queryByText("Spent")).not.toBeInTheDocument();
    expect(dialog.queryByText("Remaining")).not.toBeInTheDocument();
    expect(dialog.getByText("The DM may apply an XP cost to ranking up.")).toBeInTheDocument();
    expect(dialog.queryByRole("button", { name: "Add XP" })).not.toBeInTheDocument();
    const spendButton = dialog.getByRole("button", { name: "Spend XP" });
    expect(spendButton).toHaveClass("w-full", "border-amber-500", "text-amber-500");

    await user.click(spendButton);
    const spendDialog = within(screen.getByRole("dialog", { name: "Spend XP" }));
    const spendAmount = spendDialog.getByRole("textbox", { name: "Spend XP amount" });
    const spendReason = spendDialog.getByRole("textbox", { name: "Spend XP reason" });
    expect(
      spendDialog.queryByText(
        "Apply an XP cost to this Rank Up. It will appear under Additional XP Spent on the current Rank card."
      )
    ).not.toBeInTheDocument();
    await user.click(
      spendDialog.getByRole("button", { name: "Show information about Rank Up XP Cost" })
    );
    const costInfo = within(screen.getByRole("dialog", { name: "Rank Up XP Cost" }));
    expect(
      costInfo.getByText(
        "Apply an XP cost to this Rank Up. It will appear under Additional XP Spent on the current Rank card."
      )
    ).toBeInTheDocument();
    await user.click(costInfo.getByRole("button", { name: "Close" }));
    expect(spendAmount).toBeRequired();
    expect(spendReason).toBeRequired();
    expect(spendDialog.getByText("Amount").closest("label")).toHaveClass(colourMetadataLabelText);
    expect(spendDialog.getByText("Reason").closest("label")).toHaveClass(colourMetadataLabelText);
    expect(spendDialog.getByText("Required").closest("p")).toHaveClass("text-red-500");
    await user.type(spendAmount, "100");
    expect(spendDialog.getByRole("button", { name: "Confirm Spend" })).toBeDisabled();
    await user.type(spendReason, "Rank ceremony");
    expect(spendDialog.getByText("Spend XP").closest("h2")).toHaveClass("text-red-500");
    expect(spendDialog.getByRole("button", { name: "Confirm Spend" })).toHaveClass(
      "border-red-500",
      "text-red-500"
    );
    await user.click(spendDialog.getByRole("button", { name: "Confirm Spend" }));

    expect(onUpdate).not.toHaveBeenCalled();
    expect(dialog.getByText("Applied Rank Up XP Cost")).toBeInTheDocument();
    expect(dialog.getByText("100 XP")).toHaveClass("text-slate-200");
    expect(dialog.getByText("Rank ceremony")).toBeInTheDocument();
    expect(dialog.queryByText("Final XP Adjustments")).not.toBeInTheDocument();
    expect(
      dialog.queryByText("The DM may apply an XP cost to ranking up.")
    ).not.toBeInTheDocument();
    expect(dialog.queryByRole("button", { name: "Spend XP" })).not.toBeInTheDocument();
    const changeButton = dialog.getByRole("button", { name: "Change XP Cost" });
    expect(changeButton).not.toHaveClass("w-full");
    expect(changeButton).toHaveClass("shrink-0");
    expect(changeButton).not.toHaveClass("self-start", "sm:self-auto");
    expect(changeButton).toHaveClass("px-3", "py-1", "text-xs");
    expect(changeButton.parentElement).toHaveClass(...uiSplitRowTop.split(" "));
    expect(changeButton.parentElement).not.toHaveClass("flex-col");
    expect(changeButton.parentElement).not.toHaveClass("border", "rounded-lg");
    expect(dialog.getByText("Amount").parentElement).toHaveClass(...uiLabelValueGrid.split(" "));

    await user.click(changeButton);
    const changeDialog = within(screen.getByRole("dialog", { name: "Change XP Cost" }));
    const amountInput = changeDialog.getByRole("textbox", { name: "Change XP Cost amount" });
    const reasonInput = changeDialog.getByRole("textbox", { name: "Change XP Cost reason" });
    expect(amountInput).toHaveValue("100");
    expect(reasonInput).toHaveValue("Rank ceremony");
    await user.clear(amountInput);
    await user.type(amountInput, "150");
    await user.clear(reasonInput);
    await user.type(reasonInput, "Changed cost");
    expect(changeDialog.getByText("Change XP Cost").closest("h2")).toHaveClass("text-red-500");
    expect(changeDialog.getByRole("button", { name: "Confirm Change" })).toHaveClass(
      "border-red-500",
      "text-red-500"
    );
    await user.click(changeDialog.getByRole("button", { name: "Confirm Change" }));

    expect(dialog.getByText("150 XP")).toBeInTheDocument();
    expect(dialog.getByText("Changed cost")).toBeInTheDocument();
    expect(onUpdate).not.toHaveBeenCalled();
    await user.click(dialog.getByRole("button", { name: "Confirm Rank Up" }));
    expect(onUpdate).not.toHaveBeenCalled();
    expect(onUpdateCharacter).toHaveBeenCalledOnce();
    const changedExperience = onUpdateCharacter.mock.calls.at(-1)?.[0].experience;
    expect(changedExperience.transactions).toHaveLength(1);
    expect(changedExperience.transactions[0]).toEqual(
      expect.objectContaining({ type: "spend", amount: 150, reason: "Changed cost" })
    );
  });

  it("discards the draft path and XP cost when Rank Up is cancelled", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    const { onUpdate } = renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Veteran", careerPath: undefined },
        experience: { total: 7_000, spent: 6_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    let dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    await user.click(dialog.getByRole("button", { name: "Scout" }));
    await user.click(dialog.getByRole("button", { name: "Spend XP" }));
    const spendDialog = within(screen.getByRole("dialog", { name: "Spend XP" }));
    await user.type(spendDialog.getByRole("textbox", { name: "Spend XP amount" }), "100");
    await user.type(spendDialog.getByRole("textbox", { name: "Spend XP reason" }), "Draft cost");
    await user.click(spendDialog.getByRole("button", { name: "Confirm Spend" }));
    expect(dialog.getByText("Draft cost")).toBeInTheDocument();

    await user.click(dialog.getByRole("button", { name: "Cancel" }));
    expect(onUpdate).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    expect(dialog.getByRole("button", { name: "Confirm Rank Up" })).toBeDisabled();
    expect(dialog.getByRole("button", { name: "Scout" })).toHaveAttribute("aria-pressed", "false");
    expect(dialog.getByRole("heading", { name: "Final XP Adjustments" })).toHaveClass(
      "border-l-2",
      "text-red-500"
    );
    expect(dialog.queryByText("Applied Rank Up XP Cost")).not.toBeInTheDocument();
    expect(dialog.queryByText("Draft cost")).not.toBeInTheDocument();
  });

  it("clears an older Rank Up cost without directly changing Spent XP", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    const { onUpdate } = renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Guard", careerPath: undefined },
        experience: {
          total: 1_500,
          spent: 1_100,
          ranks: [],
          transactions: [
            {
              id: "legacy-draft-cost",
              type: "spend",
              amount: 100,
              reason: "Old saved choice",
              rankId: "guard",
            },
          ],
        },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    expect(dialog.getByText("Old saved choice")).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Cancel" }));

    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ spent: 1_100, transactions: undefined })
    );
  });

  it("opens the Rank Type picker when a sole next Rank has multiple alternatives", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Guard", careerPath: undefined },
        experience: { total: 1_500, spent: 1_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    const nextRank = dialog.getByTestId("single-next-rank");
    expect(nextRank).toHaveTextContent("Armsman");
    expect(nextRank).toHaveClass("border-fuchsia-500", "text-fuchsia-500");
    await user.click(dialog.getByRole("button", { name: "Armsman" }));

    const rankTypePicker = within(screen.getByRole("dialog", { name: "Choose Rank Type" }));
    expect(rankTypePicker.getByText("Armsman")).toBeInTheDocument();
    expect(rankTypePicker.getByText("Chaliced Commissariat Operative")).toBeInTheDocument();
    expect(rankTypePicker.getByText("Feral Warrior")).toBeInTheDocument();
  });

  it("uses the emerald Career path colour for selected and unselected branches", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    renderTab({
      character: {
        ...current,
        header: { ...current.header, rank: "Veteran", careerPath: undefined },
        experience: { total: 7_000, spent: 6_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    const scout = dialog.getByRole("button", { name: "Scout" });
    const lieutenant = dialog.getByRole("button", { name: "Lieutenant" });
    expect(scout).toHaveClass("border-emerald-500/50", "text-emerald-300/60");
    expect(lieutenant).toHaveClass("border-emerald-500/50", "text-emerald-300/60");

    await user.click(scout);
    expect(scout).toHaveClass("border-emerald-500", "text-emerald-500");
    expect(scout).not.toHaveClass("border-emerald-500/50", "text-emerald-300/60");
  });

  it("uses the semantic action colours on the page and transaction confirmations", async () => {
    const user = userEvent.setup();
    renderTab();
    const add = screen.getByRole("button", { name: "Add XP" });
    const remove = screen.getByRole("button", { name: "Remove XP" });
    const rankUp = screen.getByRole("button", { name: "Rank Up" });
    expect(add).toHaveClass("border-emerald-500", "text-emerald-500");
    expect(remove).toHaveClass("border-amber-500", "text-amber-500");
    expect(rankUp).toHaveClass("border-red-500", "text-red-500");

    await user.click(add);
    const dialog = within(screen.getByRole("dialog", { name: "Add XP" }));
    expect(dialog.getByRole("button", { name: "Cancel" })).toHaveClass(
      "border-slate-500",
      "text-slate-200"
    );
    expect(dialog.getByRole("button", { name: "Confirm Add XP" })).toHaveClass(
      "border-emerald-500",
      "text-emerald-500"
    );
    expect(dialog.getByRole("heading", { name: "Add XP" })).toHaveClass("text-red-500");
  });

  it("gives the Remove XP dialog the same red title as the other XP dialogs", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getByRole("button", { name: "Remove XP" }));
    const dialog = within(screen.getByRole("dialog", { name: "Remove XP" }));
    expect(dialog.getByRole("heading", { name: "Remove XP" })).toHaveClass("text-red-500");
  });

  it("lets an editable player add and remove XP but keeps Rank Up hidden", async () => {
    const user = userEvent.setup();
    const { onAdjustXp } = renderTab({ isDM: false });
    expect(screen.queryByText("Read-only")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add XP" }));
    const dialog = within(screen.getByRole("dialog", { name: "Add XP" }));
    await user.type(dialog.getByRole("textbox", { name: "Add XP amount" }), "200");
    await user.type(dialog.getByRole("textbox", { name: "Add XP reason" }), "Session award");
    await user.click(dialog.getByRole("button", { name: "Confirm Add XP" }));
    expect(onAdjustXp).toHaveBeenCalledWith(200, "Session award");
    expect(screen.getByRole("button", { name: "Remove XP" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Rank Up" })).not.toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Scout Rank Card" })).toBeInTheDocument();
  });

  it("hides every XP mutation from a DM while active editing is disabled", () => {
    renderTab({ editable: false });
    expect(screen.getByText("Read-only")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add XP" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove XP" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Rank Up" })).not.toBeInTheDocument();
  });

  it("shows a clear empty state before Career setup", () => {
    const data = createEmptyCharacterData({ campaignId: "campaign", recoveryCode: "recovery" });
    renderTab({ character: { ...data, id: "character" } });
    expect(
      screen.getByText("Select a Career and Rank to begin the Rank ledger.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});

describe("ExperienceTab alternate rank titles", () => {
  const secutor = {
    alternateRankId: "mechanicus-secutor",
    replacedRankId: "enginseer",
    takenAtTier: 4,
  };

  function makeTechPriest(rank: string, titleChoices?: Record<string, string>): Character {
    const current = makeCharacter();
    return {
      ...current,
      header: { ...current.header, career: "Tech-Priest", rank, careerPath: undefined },
      experience: {
        total: 3_000,
        spent: 3_000,
        ranks: [],
        alternateRanks: [{ ...secutor, ...(titleChoices ? { titleChoices } : {}) }],
      },
    };
  }

  it("names the rank card where Secutor was taken after its title", () => {
    renderTab({ character: makeTechPriest("Enginseer") });
    expect(screen.getByRole("article", { name: "Secutor Rank Card" })).toBeInTheDocument();
    expect(screen.queryByText("Rank title")).not.toBeInTheDocument();
  });

  it("offers the alternate title when ranking up and keeps the career name by default", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ character: makeTechPriest("Enginseer") });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    const titleChoice = within(dialog.getByText("Rank title").parentElement as HTMLElement);
    expect(titleChoice.getByRole("button", { name: "Tech-Priest" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(titleChoice.getByRole("button", { name: "Myrmidon" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    await user.click(dialog.getByRole("button", { name: "Confirm Rank Up" }));
    expect(onUpdateCharacter).toHaveBeenCalledWith({
      experience: expect.objectContaining({ alternateRanks: [secutor] }),
      header: expect.objectContaining({ rank: "Tech-Priest" }),
    });
  });

  it("saves the alternate title chosen while ranking up", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ character: makeTechPriest("Enginseer") });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    const titleChoice = within(dialog.getByText("Rank title").parentElement as HTMLElement);
    await user.click(titleChoice.getByRole("button", { name: "Myrmidon" }));
    await user.click(dialog.getByRole("button", { name: "Confirm Rank Up" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      experience: expect.objectContaining({
        alternateRanks: [{ ...secutor, titleChoices: { "5": "Myrmidon" } }],
      }),
      header: expect.objectContaining({ rank: "Tech-Priest" }),
    });
  });

  it("offers no title choice when the alternate rank is taken at its first rank", async () => {
    const user = userEvent.setup();
    const current = makeCharacter();
    renderTab({
      character: {
        ...current,
        header: {
          ...current.header,
          career: "Tech-Priest",
          rank: "Electro-Priest",
          careerPath: undefined,
        },
        experience: { total: 2_000, spent: 2_000, ranks: [] },
      },
    });

    await user.click(screen.getByRole("button", { name: "Rank Up" }));
    const rankTypePicker = within(screen.getByRole("dialog", { name: "Choose Rank Type" }));
    await user.click(rankTypePicker.getByText("Mechanicus Secutor"));
    const dialog = within(screen.getByRole("dialog", { name: "Confirm Rank Up" }));
    expect(dialog.queryByText("Rank title")).not.toBeInTheDocument();
  });

  it("changes the title from the rank card and can switch back to the career name", async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderTab({ character: makeTechPriest("Tech-Priest") });

    await user.click(screen.getByRole("button", { name: "Expand Tech-Priest Rank Card details" }));
    const card = within(screen.getByRole("article", { name: "Tech-Priest Rank Card" }));
    const titleChoice = within(card.getByText("Rank title").parentElement as HTMLElement);
    await user.click(titleChoice.getByRole("button", { name: "Myrmidon" }));
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        alternateRanks: [{ ...secutor, titleChoices: { "5": "Myrmidon" } }],
      })
    );
  });

  it("shows the chosen title on the card and removes it when the career name is chosen", async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderTab({
      character: makeTechPriest("Tech-Priest", { "5": "Myrmidon" }),
    });

    await user.click(screen.getByRole("button", { name: "Expand Myrmidon Rank Card details" }));
    const card = within(screen.getByRole("article", { name: "Myrmidon Rank Card" }));
    const titleChoice = within(card.getByText("Rank title").parentElement as HTMLElement);
    expect(titleChoice.getByRole("button", { name: "Myrmidon" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await user.click(titleChoice.getByRole("button", { name: "Tech-Priest" }));
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ alternateRanks: [{ ...secutor, titleChoices: {} }] })
    );
  });

  it("hides the title choice while editing is disabled", () => {
    renderTab({ character: makeTechPriest("Tech-Priest"), editable: false });
    expect(screen.queryByText("Rank title")).not.toBeInTheDocument();
  });
});

describe("ExperienceTab rank titles", () => {
  it("uses the shared card title with no size of its own", () => {
    renderTab();

    const card = screen.getByRole("article", { name: "Scout Rank Card" });
    expect(within(card).getByRole("heading", { level: 3, name: "Scout" }).className).toBe(
      uiCardTitle
    );
  });
});

describe("ExperienceTab rank card swipe area", () => {
  it("changes the purchase panel for a swipe on the card, and ignores one below it", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getByRole("button", { name: "Expand Scout Rank Card details" }));
    const scout = within(screen.getByRole("article", { name: "Scout Rank Card" }));
    const tablist = scout.getByRole("tablist", { name: "Scout Rank purchase categories" });
    const area = tablist.parentElement as HTMLElement;
    area.getBoundingClientRect = () => ({ top: 100, bottom: 300 }) as DOMRect;
    const selected = () =>
      scout
        .getAllByRole("tab", { selected: true })
        .map((tab) => tab.textContent)
        .join(",");

    swipeLeft(document.body, 600);
    expect(selected()).toBe("Career Purchases");

    swipeLeft(area, 200);
    expect(selected()).toBe("Additional XP");
  });
});
