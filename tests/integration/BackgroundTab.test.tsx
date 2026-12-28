// tests/integration/BackgroundTab.test.tsx
import { describe, it, expect, vi } from "vitest";
import { act, render, screen, within, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { BackgroundTab } from "../../src/pages/CharacterSheet/BackgroundTab";
import type { CharacterHeader, TalentsAndTraitsBlock } from "../../src/types/Character";
import {
  uiChipRow,
  uiFormLabel,
  uiRoundedDividedEntry,
  uiSplitRow,
  uiTextPlaceholder,
  uiTwoColumnFieldGrid,
} from "../../src/ui/styles/editableStyles";
import { uiPrimaryActionButtonCompact } from "../../src/ui/styles/buttonStyles";
import { colourAmberPlain, colourHeadingRule } from "../../src/ui/styles/colourTokens";
import { uiFieldLabelGap } from "../../src/ui/styles/marginStyles";
import { uiTouchHeight } from "../../src/ui/styles/sizeStyles";
import { uiWidthSmall } from "../../src/ui/styles/widthStyles";
import {
  uiCompactPopupBottomInset,
  uiCompactPopupFooterPadding,
  uiCompactPopupTopPadding,
  uiFieldGroupBeforeDivider,
  uiMultilineFieldPadding,
} from "../../src/ui/styles/paddingStyles";

type TabProps = React.ComponentProps<typeof BackgroundTab>;

function renderTab(props: Partial<TabProps> = {}) {
  const onUpdateHeader = vi.fn();
  const onUpdateTalents = vi.fn();
  const onUpdateExperience = vi.fn();
  const onUpdateInsanity = vi.fn();
  const onUpdateCybernetics = vi.fn();
  const header: CharacterHeader = { characterName: "Brother Corvus" };
  const talents: TalentsAndTraitsBlock = { homeworld: "", talents: [], traits: [] };
  const tabProps: TabProps = {
    header,
    talents,
    editable: true,
    backgroundComplete: false,
    playerName: "Cormac",
    hasLivePlayerName: false,
    playerNameProfileUnresolved: false,
    onUpdateHeader,
    onUpdateTalents,
    onUpdateCharacter: async (partial) => {
      if (partial.header) onUpdateHeader(partial.header);
      if (partial.talentsAndTraits) onUpdateTalents(partial.talentsAndTraits);
      if (partial.experience) onUpdateExperience(partial.experience);
      if (partial.insanity) onUpdateInsanity(partial.insanity);
      if (partial.cybernetics) onUpdateCybernetics(partial.cybernetics);
      return true;
    },
    ...props,
  };
  const view = render(<BackgroundTab {...tabProps} />);
  return {
    rerenderTab: (nextProps: Partial<TabProps>) =>
      view.rerender(<BackgroundTab {...tabProps} {...nextProps} />),
    onUpdateHeader,
    onUpdateTalents,
    onUpdateExperience,
    onUpdateInsanity,
    onUpdateCybernetics,
  };
}

describe("BackgroundTab", () => {
  it("uses the shared ruled headings, appearance controls and yellow measurement units", () => {
    renderTab();

    for (const name of ["Identity", "Appearance", "Background"]) {
      const heading = screen.getAllByRole("heading", { name })[0];
      expect(heading.nextElementSibling).toHaveClass(colourHeadingRule);
    }

    expect(screen.getAllByRole("button", { name: "Age" })[0]).toHaveClass(uiTouchHeight);
    for (const [label, unit] of [
      ["Height", "m"],
      ["Weight", "kg"],
    ]) {
      const input = screen.getAllByRole("textbox", { name: label })[0];
      expect(input).toHaveClass(uiTouchHeight);
      expect(input).toHaveAttribute("autocomplete", "off");
      expect(input).toHaveAccessibleDescription(unit);
      expect(within(input.parentElement!).getByText(unit)).toHaveClass(colourAmberPlain);
      const fieldLabel = screen.getAllByText(label, { selector: "label" })[0];
      expect(fieldLabel).toHaveClass(uiFieldLabelGap);
      expect(fieldLabel.parentElement?.parentElement).toHaveClass(
        ...uiTwoColumnFieldGrid.split(" ")
      );
    }

    for (const name of ["Gender", "Skin", "Hair", "Eyes"]) {
      for (const field of screen.getAllByRole("button", { name: `Select ${name}` })) {
        expect(field).toHaveClass(...uiRoundedDividedEntry.split(" "), uiTouchHeight);
        expect(field).not.toHaveClass("border");
        expect(field.parentElement?.parentElement).toHaveClass(
          ...uiTwoColumnFieldGrid.split(" "),
          uiFieldGroupBeforeDivider
        );
      }
    }
  });

  it("uses the shared multiline padding and keeps each Background text area's row count", () => {
    renderTab();

    for (const [name, rows] of [
      ["Detailed Appearance", "4"],
      ["Personal History", "3"],
    ]) {
      for (const field of screen.getAllByRole("textbox", { name })) {
        expect(field).toHaveAttribute("rows", rows);
        expect(field).toHaveClass(...uiMultilineFieldPadding.split(" "));
      }
    }
  });

  it("saves a temporary Player Name while no live profile name exists", () => {
    vi.useFakeTimers();
    try {
      const { onUpdateHeader } = renderTab();
      const playerName = screen.getAllByLabelText("Player Name")[0];

      fireEvent.change(playerName, { target: { value: "Cormac Vale" } });
      fireEvent.blur(playerName);

      expect(onUpdateHeader).toHaveBeenCalledOnce();
      expect(onUpdateHeader).toHaveBeenCalledWith(
        expect.objectContaining({ playerName: "Cormac Vale" }),
        { optimistic: true }
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("locks Player Name when a live profile name exists", () => {
    renderTab({ hasLivePlayerName: true });

    expect(screen.getAllByLabelText("Player Name")[0]).toBeDisabled();
  });

  it("keeps Player Name locked until the owner profile lookup finishes", () => {
    renderTab({ playerNameProfileUnresolved: true });

    expect(screen.getAllByLabelText("Player Name")[0]).toBeDisabled();
  });

  it("coalesces Character Name typing and flushes the final value on blur without a duplicate", () => {
    vi.useFakeTimers();
    try {
      const { onUpdateHeader } = renderTab();
      const name = screen.getAllByLabelText("Character Name")[0];

      fireEvent.change(name, { target: { value: "B" } });
      fireEvent.change(name, { target: { value: "Brother" } });
      fireEvent.change(name, { target: { value: "Brother Corvin" } });
      expect(onUpdateHeader).not.toHaveBeenCalled();

      fireEvent.blur(name);
      expect(onUpdateHeader).toHaveBeenCalledOnce();
      expect(onUpdateHeader).toHaveBeenCalledWith(
        expect.objectContaining({ characterName: "Brother Corvin" })
      );
      act(() => vi.advanceTimersByTime(600));
      expect(onUpdateHeader).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it("selects a career with no starting choices and assigns its starting rank immediately", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab({
      talents: { homeworld: "hive-world", talents: [], traits: [] },
    });

    await user.click(screen.getByRole("button", { name: "Select Career" }));
    await user.click(screen.getByText("Arbitrator"));

    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ career: "Arbitrator", rank: "Trooper" })
    );
  });

  it("offers Adepta Sororitas to an allowed origin and assigns Novice", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab({
      talents: { homeworld: "feral-world", talents: [], traits: [] },
    });

    await user.click(screen.getByRole("button", { name: "Select Career" }));
    await user.click(screen.getByText("Adepta Sororitas"));

    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ career: "Adepta Sororitas", rank: "Novice" })
    );
  });

  it("shows the Adepta Sororitas requirements and complete starting package", async () => {
    const user = userEvent.setup();
    renderTab({ talents: { homeworld: "feral-world", talents: [], traits: [] } });

    await user.click(screen.getByRole("button", { name: "Select Career" }));
    await user.click(
      screen.getByRole("button", { name: "Show information about Adepta Sororitas" })
    );

    const modal = screen.getByRole("dialog", { name: "Adepta Sororitas" });
    expect(within(modal).getByText("Requirements")).toBeInTheDocument();
    expect(within(modal).getByText("Starting Skills")).toBeInTheDocument();
    expect(within(modal).getByText("Starting Talents")).toBeInTheDocument();
    expect(within(modal).getByText("Starting Gear")).toBeInTheDocument();
    expect(
      within(modal).getByText("Ring of Suffrage (counts as a charm)", { selector: "li" })
    ).toBeInTheDocument();
    expect(within(modal).getByText("70+2d10 Thrones")).toBeInTheDocument();
    expect(within(modal).getByText("Supine Class")).toBeInTheDocument();
  });

  it("pauses on a career with starting choices, then commits once they're resolved", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader, onUpdateTalents } = renderTab({
      talents: { homeworld: "feral-world", talents: [], traits: [] },
    });

    await user.click(screen.getByRole("button", { name: "Select Career" }));
    await user.click(screen.getByText("Guardsman"));

    expect(onUpdateHeader).not.toHaveBeenCalled();
    expect(screen.getByText("Guardsman Starting Choices")).toBeInTheDocument();

    await user.click(screen.getByText("Swim"));
    await user.click(screen.getByText("Pistol Training (Las)"));
    await user.click(screen.getByText("Basic Weapon Training (SP)"));
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ career: "Guardsman", rank: "Conscript" })
    );
    expect(onUpdateTalents).toHaveBeenCalledWith(
      expect.objectContaining({
        careerStartingChoices: { skillChoices: { 1: 1 }, talentChoices: { 1: 1, 3: 1 } },
      })
    );
  });

  it("shows the XP-managed Rank as read-only even while Background is editable", () => {
    renderTab({
      header: {
        characterName: "Brother Corvus",
        career: "Guardsman",
        rank: "Conscript",
      },
      talents: { homeworld: "feral-world", talents: [], traits: [] },
    });
    expect(screen.getAllByText("Conscript").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Change Rank" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Select Rank" })).not.toBeInTheDocument();
  });

  it("selects a Rank 1 Alternate Rank as the character-creation Advance Scheme", async () => {
    const user = userEvent.setup();
    const { onUpdateExperience } = renderTab({
      header: {
        characterName: "Brother Corvus",
        career: "Assassin",
        rank: "Sell-Steel",
      },
      talents: { homeworld: "hive-world", talents: [], traits: [] },
      experience: { total: 0, spent: 0, ranks: [] },
    });

    expect(screen.getByRole("button", { name: "Change Advance Scheme" })).toHaveTextContent(
      "Sell-Steel"
    );
    expect(screen.getByText("Sell-Steel")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Change Advance Scheme" }));
    const picker = within(screen.getByRole("dialog", { name: "Advance Scheme" }));
    await user.click(picker.getByRole("button", { name: "Metallican Gunslinger" }));

    expect(onUpdateExperience).toHaveBeenCalledWith({
      total: 0,
      spent: 0,
      ranks: [],
      alternateRanks: [
        {
          alternateRankId: "metallican-gunslinger",
          replacedRankId: "sell-steel",
          takenAtTier: 1,
        },
      ],
    });
  });

  it("opens the Advance Scheme picker automatically after saving an eligible Career on the sheet", async () => {
    const user = userEvent.setup();
    const { rerenderTab, onUpdateHeader } = renderTab({
      talents: { homeworld: "feral-world", talents: [], traits: [] },
      experience: { total: 0, spent: 0, ranks: [] },
    });

    await user.click(screen.getByRole("button", { name: "Select Career" }));
    await user.click(screen.getByRole("button", { name: "Assassin" }));
    const header = { characterName: "Brother Corvus", career: "Assassin", rank: "Sell-Steel" };
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining(header));
    rerenderTab({ header });

    const picker = within(await screen.findByRole("dialog", { name: "Advance Scheme" }));
    expect(picker.getByRole("button", { name: "Sell-Steel" })).toBeInTheDocument();
    expect(picker.getByRole("button", { name: "Metallican Gunslinger" })).toBeInTheDocument();
  });

  it("locks the chosen Rank 1 scheme after Background is confirmed", async () => {
    const user = userEvent.setup();
    const { rerenderTab } = renderTab({
      header: { characterName: "Brother Corvus", career: "Assassin", rank: "Sell-Steel" },
      talents: { homeworld: "feral-world", talents: [], traits: [] },
      experience: {
        total: 0,
        spent: 0,
        ranks: [],
        alternateRanks: [
          { alternateRankId: "metallican-gunslinger", replacedRankId: "sell-steel", takenAtTier: 1 },
        ],
      },
    });

    await user.click(screen.getByRole("button", { name: "Change Advance Scheme" }));
    expect(screen.getByRole("dialog", { name: "Advance Scheme" })).toBeInTheDocument();
    rerenderTab({ backgroundComplete: true });

    expect(screen.queryByRole("dialog", { name: "Advance Scheme" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change Advance Scheme" })).not.toBeInTheDocument();
    expect(screen.getByText("Metallican Gunslinger")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show information about Rank" })).toBeEnabled();
  });

  it("records the Warden advance scheme and its required 1d5 Insanity result", async () => {
    const user = userEvent.setup();
    const { onUpdateExperience, onUpdateInsanity } = renderTab({
      header: {
        characterName: "Kae Drusil",
        career: "Arbitrator",
        rank: "Trooper",
      },
      talents: { homeworld: "hive-world", talents: [], traits: [] },
      experience: { total: 0, spent: 0, ranks: [] },
      insanity: { points: 2, disorders: [] },
    });

    await user.click(screen.getByRole("button", { name: "Change Advance Scheme" }));
    const picker = within(screen.getByRole("dialog", { name: "Advance Scheme" }));
    await user.click(picker.getByRole("button", { name: "Warden of the Divisio Immoralis" }));

    const acquisition = within(screen.getByRole("dialog", { name: "Insanity Gained (1d5)" }));
    await user.click(acquisition.getByRole("button", { name: "3 Insanity Points" }));

    expect(onUpdateExperience).toHaveBeenCalledWith({
      total: 0,
      spent: 0,
      ranks: [],
      alternateRanks: [
        {
          alternateRankId: "warden-divisio-immoralis",
          replacedRankId: "trooper",
          takenAtTier: 1,
          grantSelections: { "insanity-gained": "3" },
        },
      ],
    });
    expect(onUpdateInsanity).toHaveBeenCalledWith({ points: 5, disorders: [] });
  });

  it("offers Reclamator as the Scum character-creation Advance Scheme", async () => {
    const user = userEvent.setup();
    const { onUpdateExperience } = renderTab({
      header: {
        characterName: "Obadiah Plex",
        career: "Scum",
        rank: "Dreg",
      },
      talents: { homeworld: "hive-world", talents: [], traits: [] },
      experience: { total: 0, spent: 0, ranks: [] },
    });

    await user.click(screen.getByRole("button", { name: "Change Advance Scheme" }));
    const picker = within(screen.getByRole("dialog", { name: "Advance Scheme" }));
    await user.click(picker.getByRole("button", { name: "Reclamator" }));

    expect(onUpdateExperience).toHaveBeenCalledWith({
      total: 0,
      spent: 0,
      ranks: [],
      alternateRanks: [
        {
          alternateRankId: "reclamator",
          replacedRankId: "dreg",
          takenAtTier: 1,
        },
      ],
    });
  });

  it("assigns a new Career's starting Rank and clears the old Career path", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab({
      header: {
        characterName: "Brother Corvus",
        career: "Guardsman",
        rank: "Scout",
        careerPath: "Scout",
      },
      talents: { homeworld: "feral-world", talents: [], traits: [] },
    });

    await user.click(screen.getByRole("button", { name: "Change Career" }));
    await user.click(screen.getByText("Assassin"));

    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({
        career: "Assassin",
        rank: "Sell-Steel",
        careerPath: undefined,
      })
    );
  });

  it("shows career and rank reference information", async () => {
    const user = userEvent.setup();
    renderTab({
      header: {
        characterName: "Brother Corvus",
        career: "Guardsman",
        rank: "Conscript",
      },
    });

    await user.click(screen.getByRole("button", { name: "Show information about Guardsman" }));
    expect(
      screen.getByText(/Guardsmen are the fighters, killers and warriors/)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getAllByText("Rank 1").length).toBeGreaterThan(0);
    expect(screen.getAllByText("0–499 XP").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Show information about Rank" }));
    const rankModal = within(screen.getByRole("dialog", { name: "Rank" }));
    expect(
      rankModal.getByText(/Your Rank is determined by the total amount of Experience Points/)
    ).toBeInTheDocument();
    expect(rankModal.queryByText("XP Level")).not.toBeInTheDocument();
  });

  it("adds the selected homeworld's career text to the existing career modal", async () => {
    const user = userEvent.setup();
    renderTab({
      header: { characterName: "Brother Corvus", career: "Adept" },
      talents: { homeworld: "forge-world", talents: [], traits: [] },
    });

    await user.click(screen.getByRole("button", { name: "Show information about Adept" }));

    const modal = screen.getByRole("dialog", { name: "Adept" });
    expect(within(modal).getByText("Forge World Background")).toBeInTheDocument();
    expect(
      within(modal).getByText(/Forge world Adepts toil among the gathered wisdom/)
    ).toBeInTheDocument();
  });

  it("puts the Cleric's starting benefits in lists and keeps each choice together", async () => {
    const user = userEvent.setup();
    renderTab({
      header: { characterName: "Brother Corvus", career: "Cleric" },
      talents: { homeworld: "hive-world", talents: [], traits: [] },
    });

    await user.click(screen.getByRole("button", { name: "Show information about Cleric" }));

    const modal = within(screen.getByRole("dialog", { name: "Cleric" }));
    expect(modal.getByText("Hive World Background")).toBeInTheDocument();
    expect(modal.getAllByRole("list")).toHaveLength(3);
    for (const choice of [
      "Performer (Singer) (Fel) or Trade (Copyist) (Int)",
      "Basic Weapon Training (Primitive) or Thrown Weapon Training (Primitive)",
      "stub revolver and 6 bullets or autopistol and 1 clip",
    ]) {
      expect(modal.getByText(choice, { selector: "li" })).toBeInTheDocument();
    }
  });

  it("keeps commas inside a starting item's parenthetical details", async () => {
    const user = userEvent.setup();
    renderTab({
      header: { characterName: "Brother Corvus", career: "Tech-Priest" },
      talents: { homeworld: "forge-world", talents: [], traits: [] },
    });

    await user.click(screen.getByRole("button", { name: "Show information about Tech-Priest" }));

    const modal = within(screen.getByRole("dialog", { name: "Tech-Priest" }));
    expect(
      modal.getByText("1d10 spare parts (power cells, wires, chronometers etc)", { selector: "li" })
    ).toBeInTheDocument();
  });

  it("keeps the Career selector unavailable until a Homeworld is selected", () => {
    renderTab();
    const career = screen.getByRole("button", { name: "Select Career" });
    expect(career).toBeDisabled();
    expect(career).toHaveAccessibleDescription("Select a homeworld first");
    expect(screen.queryByRole("button", { name: "Select Rank" })).not.toBeInTheDocument();
  });

  it("selects a divination from the reference list", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();

    await user.click(screen.getByRole("button", { name: "Show information about Divination" }));
    const overview = screen.getByRole("dialog", { name: "Divination" });
    expect(within(overview).getByText(/Many folk look to the Imperial Tarot/)).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Search divinations…")).not.toBeInTheDocument();
    await user.click(within(overview).getByRole("button", { name: "Close" }));

    await user.click(screen.getByRole("button", { name: "Select Divination" }));
    await user.click(screen.getByText("“Trust in your fear.”"));

    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ divination: "Trust in your fear." }),
      { optimistic: true }
    );
  });

  it.each([
    ["editable", true],
    ["read-only", false],
  ])("shows the selected divination effect independently in the %s view", async (_, editable) => {
    const user = userEvent.setup();
    const result = "Mutation without, corruption within.";
    renderTab({
      editable,
      header: {
        characterName: "Brother Corvus",
        divination: result,
      },
    });

    const info = screen.getByRole("button", { name: `Show information about ${result}` });
    const picker = screen.queryByRole("button", { name: "Change Divination" });
    if (editable) {
      expect(picker).toHaveAccessibleDescription(/Mutation without, corruption within\./);
      expect(picker).not.toContainElement(info);
    } else {
      expect(picker).not.toBeInTheDocument();
    }

    await user.click(info);
    const effect = screen.getByRole("dialog", { name: result });
    expect(
      within(effect).getByText("Begin play with one Minor Mutation (see page 334 of the Core Rulebook).")
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Divination" })).not.toBeInTheDocument();
    await user.click(within(effect).getByRole("button", { name: "Close" }));

    if (picker) {
      await user.click(picker);
      expect(screen.getByPlaceholderText("Search divinations…")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Close" }));
    }

    await user.click(screen.getByRole("button", { name: "Show information about Divination" }));
    const overview = screen.getByRole("dialog", { name: "Divination" });
    expect(within(overview).getByText(/Many folk look to the Imperial Tarot/)).toBeInTheDocument();
  });

  it("opens the Sanctioning Effect details from beside the effect name in the read-only tile", async () => {
    const user = userEvent.setup();
    renderTab({
      editable: false,
      header: { characterName: "Brother Corvus", career: "Imperial Psyker", rank: "Sanctionite" },
      talents: {
        homeworld: "feral-world",
        talents: [],
        traits: [],
        careerTraitAcquisition: {
          sanctioning: { resultId: "unlovely-memories", resultName: "Unlovely Memories" },
        },
      },
    });

    const effectName = screen.getByText("Unlovely Memories");
    const info = within(effectName.parentElement!).getByRole("button", {
      name: "Show information about Unlovely Memories",
    });
    await user.click(info);
    const modal = screen.getByRole("dialog", { name: "Unlovely Memories" });
    expect(within(modal).getByText(/Gain 1d5 Insanity Points\./)).toBeInTheDocument();
  });

  it("shows a placeholder when no homeworld is selected", () => {
    renderTab();
    const tile = screen.getByRole("button", { name: "Select Homeworld" });
    expect(tile).toHaveTextContent("Select homeworld");
    expect(tile).toHaveClass(...uiRoundedDividedEntry.split(" "), uiTouchHeight);
  });

  it("saves a Homeworld change that removes the Career as one combined save", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn().mockResolvedValue(true);
    renderTab({
      header: { characterName: "Brother Corvus", career: "Imperial Psyker", rank: "Sanctionite" },
      talents: {
        homeworld: "feral-world",
        talents: [],
        traits: [],
        careerTraitAcquisition: {
          sanctioning: { resultId: "optical-rupture", resultName: "Optical Rupture" },
        },
      },
      cybernetics: [
        {
          id: "sanctioned-eyes",
          name: "Cybernetic Senses",
          craftsmanship: "Common",
          grantedByTalentEntryUid: "career:imperial-psyker:sanctioned-psyker",
        },
        { id: "independent", name: "Bionic Arm", craftsmanship: "Common" },
      ],
      onUpdateCharacter,
    });
    await user.click(screen.getByRole("button", { name: "Change Homeworld" }));
    await user.click(screen.getByText("Forge World"));

    expect(onUpdateCharacter).toHaveBeenCalledTimes(1);
    expect(onUpdateCharacter).toHaveBeenCalledWith({
      talentsAndTraits: expect.objectContaining({ careerTraitAcquisition: undefined }),
      header: expect.objectContaining({ career: "", rank: "", careerPath: undefined }),
      cybernetics: [expect.objectContaining({ id: "independent" })],
    });
  });

  it("keeps the Career picker open with a waiting row until the pick is saved", async () => {
    const user = userEvent.setup();
    let settle: (saved: boolean) => void = () => {};
    const onUpdateCharacter = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          settle = resolve;
        })
    );
    renderTab({
      talents: { homeworld: "hive-world", talents: [], traits: [] },
      onUpdateCharacter,
    });

    await user.click(screen.getByRole("button", { name: "Select Career" }));
    await user.click(screen.getByText("Arbitrator"));

    const row = screen.getByRole("button", { name: "Arbitrator" });
    expect(row).toHaveAttribute("aria-busy", "true");
    expect(onUpdateCharacter).toHaveBeenCalledTimes(1);
    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        header: expect.objectContaining({ career: "Arbitrator", rank: "Trooper" }),
      })
    );

    await act(async () => {
      settle(true);
    });
    await waitFor(() => expect(screen.queryByText("Arbitrator")).not.toBeInTheDocument());
  });

  it("keeps the Career picker open when the server refuses the pick", async () => {
    const user = userEvent.setup();
    let settle: (saved: boolean) => void = () => {};
    const onUpdateCharacter = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          settle = resolve;
        })
    );
    renderTab({
      talents: { homeworld: "hive-world", talents: [], traits: [] },
      onUpdateCharacter,
    });

    await user.click(screen.getByRole("button", { name: "Select Career" }));
    await user.click(screen.getByText("Arbitrator"));
    await act(async () => {
      settle(false);
    });

    const row = screen.getByRole("button", { name: "Arbitrator" });
    expect(row).not.toHaveAttribute("aria-busy");
    expect(row).toBeEnabled();
  });

  it("selects a homeworld via its picker", async () => {
    const user = userEvent.setup();
    const { onUpdateTalents } = renderTab();

    await user.click(screen.getByRole("button", { name: "Select Homeworld" }));
    await user.click(screen.getByText("Hive World"));

    expect(onUpdateTalents).toHaveBeenCalledWith(
      expect.objectContaining({ homeworld: "hive-world" })
    );
  });

  it("removes a Career-granted Optical Rupture implant when a Homeworld change invalidates Imperial Psyker", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader, onUpdateCybernetics } = renderTab({
      header: { characterName: "Brother Corvus", career: "Imperial Psyker", rank: "Sanctionite" },
      talents: {
        homeworld: "feral-world",
        talents: [],
        traits: [],
        careerTraitAcquisition: {
          sanctioning: { resultId: "optical-rupture", resultName: "Optical Rupture" },
        },
      },
      cybernetics: [
        {
          id: "sanctioned-eyes",
          name: "Cybernetic Senses",
          craftsmanship: "Common",
          grantedByTalentEntryUid: "career:imperial-psyker:sanctioned-psyker",
        },
        { id: "independent", name: "Bionic Arm", craftsmanship: "Common" },
      ],
    });
    await user.click(screen.getByRole("button", { name: "Change Homeworld" }));
    await user.click(screen.getByText("Forge World"));
    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ career: "", rank: "", careerPath: undefined })
    );
    expect(onUpdateCybernetics).toHaveBeenCalledWith([
      expect.objectContaining({ id: "independent" }),
    ]);
  });

  it("shows the current homeworld with its source chip", () => {
    renderTab({ talents: { homeworld: "hive-world", talents: [], traits: [] } });
    expect(screen.getByText("Hive World")).toBeInTheDocument();
    expect(screen.getByText("CR")).toBeInTheDocument();
  });

  it("lists homeworld skills and traits with their existing information modals", async () => {
    const user = userEvent.setup();
    renderTab({ talents: { homeworld: "feral-world", talents: [], traits: [] } });

    await user.click(screen.getByRole("button", { name: "Show information about Feral World" }));

    const modal = screen.getByRole("dialog", { name: "Feral World" });
    expect(within(modal).getByText("Starting Skills")).toBeInTheDocument();
    expect(within(modal).getByText("Starting Traits")).toBeInTheDocument();
    expect(within(modal).queryByText("Gain this skill.")).not.toBeInTheDocument();
    expect(within(modal).getByText("Speak Language (Tribal Dialect)")).toBeInTheDocument();
    expect(within(modal).getByText("Iron Stomach")).toBeInTheDocument();
    expect(
      within(modal).getByRole("button", {
        name: "Show information about Speak Language (Tribal Dialect)",
      })
    ).toBeInTheDocument();
    expect(
      within(modal).getByRole("button", { name: "Show information about Iron Stomach" })
    ).toBeInTheDocument();
    expect(within(modal).queryByText("01–15")).not.toBeInTheDocument();
  });

  it("keeps distinct skill rules in the homeworld information", async () => {
    const user = userEvent.setup();
    renderTab({ talents: { homeworld: "forge-world", talents: [], traits: [] } });

    await user.click(screen.getByRole("button", { name: "Show information about Forge World" }));

    const modal = within(screen.getByRole("dialog", { name: "Forge World" }));
    expect(modal.getAllByText("Basic Skill")).toHaveLength(2);
  });

  it("filters careers to the selected homeworld", async () => {
    const user = userEvent.setup();
    renderTab({ talents: { homeworld: "feral-world", talents: [], traits: [] } });

    await user.click(screen.getByRole("button", { name: "Select Career" }));

    expect(screen.getByText("Assassin")).toBeInTheDocument();
    expect(screen.queryByText("Arbitrator")).not.toBeInTheDocument();
  });

  it("hides the homeworld action when not editable", () => {
    renderTab({ editable: false });
    expect(screen.queryByRole("button", { name: "Select Homeworld" })).not.toBeInTheDocument();
  });

  it("selects a skin option", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Skin" })[0]);
    await user.click(screen.getByText("Tan"));
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ skin: "Tan" }), {
      optimistic: true,
    });
  });

  it("selects a hair option", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Hair" })[0]);
    await user.click(screen.getByText("Auburn"));
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ hair: "Auburn" }), {
      optimistic: true,
    });
  });

  it("selects an eyes option", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Eyes" })[0]);
    await user.click(screen.getByText("Violet"));
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ eyes: "Violet" }), {
      optimistic: true,
    });
  });

  it.each([true, false])("uses shared Quirks controls and empty text (editable %s)", (editable) => {
    renderTab({ editable });

    for (const label of screen.getAllByText("Quirks")) {
      expect(label).toHaveClass(...uiFormLabel.split(" "));
      const row = label.parentElement!;
      expect(row).toHaveClass(...uiSplitRow.split(" "), uiFieldLabelGap);
      const addButton = within(row).queryByRole("button", { name: "Add Quirk" });
      if (editable) {
        expect(addButton).toHaveClass(...uiPrimaryActionButtonCompact.split(" "));
      } else {
        expect(addButton).not.toBeInTheDocument();
      }
    }

    for (const message of screen.getAllByText("No quirks yet.")) {
      expect(message).toHaveClass(uiTextPlaceholder);
    }
  });

  it("adds a quirk", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Quirk" })[0]);
    await user.click(screen.getByText("Bald"));
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ quirks: ["Bald"] }), {
      optimistic: true,
    });
  });

  it("keeps the quirk picker open after adding one, so multiple can be added", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Quirk" })[0]);
    await user.click(screen.getByText("Bald"));
    expect(screen.getByRole("dialog", { name: "Add Quirk" })).toBeInTheDocument();
  });

  it("excludes already-added quirks from the picker", async () => {
    const user = userEvent.setup();
    renderTab({ header: { characterName: "Brother Corvus", quirks: ["Bald"] } });
    await user.click(screen.getAllByRole("button", { name: "Add Quirk" })[0]);
    const modal = screen.getByRole("dialog", { name: "Add Quirk" });
    expect(within(modal).queryByText("Bald")).not.toBeInTheDocument();
  });

  it("adds a custom quirk through Other and returns to the filtered picker", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab({
      header: { characterName: "Brother Corvus", quirks: ["Bald"] },
    });
    await user.click(screen.getAllByRole("button", { name: "Add Quirk" })[0]);
    const picker = within(screen.getByRole("dialog", { name: "Add Quirk" }));
    expect(picker.getAllByRole("button").at(-1)).toHaveAccessibleName("Other");
    await user.type(picker.getByRole("searchbox"), "taps a rhythm");
    await user.click(picker.getByRole("button", { name: "Other" }));

    const form = within(screen.getByRole("dialog", { name: "Other" }));
    const rename = form.getByLabelText("Rename");
    const save = form.getByRole("button", { name: "Save" });
    fireEvent.change(rename, { target: { value: " bald " } });
    expect(save).toBeDisabled();
    expect(rename).toHaveAccessibleDescription("This quirk is already on this character.");
    expect(onUpdateHeader).not.toHaveBeenCalled();

    fireEvent.change(rename, { target: { value: "  Taps a rhythm  " } });
    await user.click(save);
    expect(onUpdateHeader).toHaveBeenCalledOnce();
    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ quirks: ["Bald", "Taps a rhythm"] }),
      { optimistic: true }
    );
    const returnedPicker = within(screen.getByRole("dialog", { name: "Add Quirk" }));
    expect(returnedPicker.getByRole("searchbox")).toHaveValue("taps a rhythm");
  });

  it("cancels the Other quirk form or adds Other as-is when left blank", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Add Quirk" })[0]);
    await user.click(screen.getByRole("button", { name: "Other" }));
    fireEvent.change(screen.getByLabelText("Rename"), { target: { value: "Tall" } });
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onUpdateHeader).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Add Quirk" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Other" }));
    expect(screen.getByLabelText("Rename")).toHaveValue("");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ quirks: ["Other"] }), {
      optimistic: true,
    });
  });

  it("asks before removing a quirk and waits for the save result", async () => {
    const user = userEvent.setup();
    let settleFirstRemoval: (saved: boolean) => void = () => {};
    const onUpdateHeader = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            settleFirstRemoval = resolve;
          })
      )
      .mockResolvedValueOnce(true);

    renderTab({
      header: { characterName: "Brother Corvus", quirks: ["Bald", "Hairy"] },
      onUpdateHeader,
    });

    const removeBald = screen.getAllByRole("button", { name: "Remove Bald" })[0];
    expect(removeBald.parentElement?.parentElement).toHaveClass(...uiChipRow.split(" "));
    expect(screen.queryByText("No quirks yet.")).not.toBeInTheDocument();
    await user.click(removeBald);

    const dialog = screen.getByRole("dialog", { name: "Remove Quirk" });
    expect(within(dialog).getByText("Remove Bald from this character?")).toBeInTheDocument();
    expect(onUpdateHeader).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Remove" }));
    expect(onUpdateHeader).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ quirks: ["Hairy"] })
    );
    await waitFor(() => expect(dialog.querySelector('[aria-busy="true"]')).not.toBeNull());

    await act(async () => {
      settleFirstRemoval(false);
    });
    await waitFor(() => expect(dialog.querySelector('[aria-busy="true"]')).toBeNull());
    expect(dialog).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Remove Quirk" })).not.toBeInTheDocument()
    );
  });

  it("accepts a valid whole-number age and rejects zero", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Age" })[0]);
    const ageInput = screen.getAllByRole("textbox", { name: "Age" })[0];
    fireEvent.change(ageInput, { target: { value: "0" } });
    expect(ageInput).toHaveValue("");
    fireEvent.change(ageInput, { target: { value: "25" } });
    fireEvent.blur(ageInput);
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ age: 25 }));
  });

  it("shows the Sanctioned Psyker age increase applied on top of a manually entered age, even after re-editing", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab({
      header: { characterName: "Brother Corvus", age: 20 },
      talents: {
        homeworld: "",
        talents: [],
        traits: [],
        careerTraitAcquisition: {
          sanctioning: { resultId: "hunted", resultName: "Hunted", ageIncrease: 10 },
        },
      },
    });
    expect(screen.getAllByRole("button", { name: "Age" })[0]).toHaveTextContent("30");
    expect(screen.getAllByRole("button", { name: "Age" })[0]).toHaveClass(
      "enabled:hover:bg-slate-800",
      "active:scale-press"
    );

    await user.click(screen.getAllByRole("button", { name: "Age" })[0]);
    const ageInput = screen.getAllByRole("textbox", { name: "Age" })[0];
    expect(ageInput).toHaveValue("20");
    fireEvent.change(ageInput, { target: { value: "50" } });
    fireEvent.blur(ageInput);
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ age: 50 }));
  });

  it("accepts a whole-number weight and rejects a decimal", () => {
    const { onUpdateHeader } = renderTab();
    const weightInput = screen.getAllByLabelText("Weight")[0];
    fireEvent.change(weightInput, { target: { value: "65.5" } });
    expect(onUpdateHeader).not.toHaveBeenCalled();
    fireEvent.change(weightInput, { target: { value: "65" } });
    expect(onUpdateHeader).not.toHaveBeenCalled();
    fireEvent.blur(weightInput);
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ weight: 65 }));
  });

  it("accepts a height with up to 2 decimal places and rejects a third", () => {
    const { onUpdateHeader } = renderTab();
    const heightInput = screen.getAllByLabelText("Height")[0];
    fireEvent.change(heightInput, { target: { value: "1.905" } });
    expect(onUpdateHeader).not.toHaveBeenCalled();
    expect(heightInput).toHaveValue("");
    fireEvent.change(heightInput, { target: { value: "1.9" } });
    expect(onUpdateHeader).not.toHaveBeenCalled();
    fireEvent.blur(heightInput);
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ height: 1.9 }));
  });

  it("coalesces long description typing and flushes the final value on blur", () => {
    vi.useFakeTimers();
    const { onUpdateHeader } = renderTab();
    const description = screen.getAllByLabelText("Detailed Appearance")[0];
    expect(description).toHaveAttribute(
      "placeholder",
      "Use this space to describe your character’s appearance in more detail."
    );

    fireEvent.change(description, { target: { value: "A" } });
    fireEvent.change(description, { target: { value: "A long description" } });
    expect(onUpdateHeader).not.toHaveBeenCalled();

    fireEvent.blur(description);
    expect(onUpdateHeader).toHaveBeenCalledOnce();
    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ description: "A long description" })
    );
    vi.useRealTimers();
  });

  it("sets gender directly for Male and Female", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Gender" })[0]);
    await user.click(screen.getByRole("button", { name: "Female" }));
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ gender: "Female" }), {
      optimistic: true,
    });
  });

  it("selects Other as a standalone value when left blank", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Gender" })[0]);
    await user.click(screen.getByRole("button", { name: "Other" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ gender: "Other" }), {
      optimistic: true,
    });
  });

  it("lets a custom name be typed for Other", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Gender" })[0]);
    await user.click(screen.getByRole("button", { name: "Other" }));
    const dialog = screen.getByRole("dialog", { name: "Other" });
    const form = within(dialog).getByLabelText("Rename").closest("form");
    expect(dialog).toHaveClass(uiWidthSmall);
    expect(form).toHaveClass(uiCompactPopupBottomInset);
    expect(form?.parentElement).toHaveClass(uiCompactPopupTopPadding);
    const submit = within(dialog).getByRole("button", { name: "Save" });
    expect(submit.parentElement?.parentElement?.parentElement).toHaveClass(
      ...uiCompactPopupFooterPadding.split(" ")
    );
    expect(submit.nextElementSibling).toHaveTextContent("Cancel");
    fireEvent.change(screen.getByLabelText("Rename"), { target: { value: "Non-binary" } });
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ gender: "Non-binary" }), {
      optimistic: true,
    });
  });

  it("returns from the Other screen with the Close cross or Cancel, never a Back arrow", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Gender" })[0]);
    await user.click(screen.getByRole("button", { name: "Other" }));
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("button", { name: "Female" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Other" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Female" })).toBeInTheDocument();
  });

  it("pre-fills the custom name when re-editing an existing custom gender", async () => {
    const user = userEvent.setup();
    renderTab({ header: { characterName: "Brother Corvus", gender: "Ecclesiarchy-blessed" } });
    await user.click(screen.getAllByRole("button", { name: "Change Gender" })[0]);
    expect(
      screen.getByRole("button", { name: "Other" }).closest<HTMLElement>(".overflow-hidden")
    ).toHaveClass("!bg-slate-800");
    await user.click(screen.getByRole("button", { name: "Other" }));
    expect(screen.getByLabelText("Rename")).toHaveValue("Ecclesiarchy-blessed");
  });

  it("shows the selected gender on the closed field", () => {
    renderTab({ header: { characterName: "Brother Corvus", gender: "Ecclesiarchy-blessed" } });
    expect(screen.getAllByText("Ecclesiarchy-blessed").length).toBeGreaterThan(0);
  });

  it("lists skin presets alphabetically with Other at the end", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Skin" })[0]);
    const modal = screen.getByRole("dialog", { name: "Skin" });
    const rows = within(modal)
      .getAllByRole("button")
      .filter((button) => button.hasAttribute("aria-pressed"))
      .map((button) => button.getAttribute("aria-label") ?? "");
    const presets = rows.slice(0, -1);
    expect(presets).toEqual([...presets].sort((a, b) => a.localeCompare(b)));
    expect(rows.at(-1)).toBe("Other");
  });

  it.each([
    ["Skin", "skin"],
    ["Hair", "hair"],
    ["Eyes", "eyes"],
  ] as const)("reopens and saves a custom %s value through Other", async (label, field) => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab({
      header: { characterName: "Brother Corvus", [field]: "Silver flecks" },
    });

    await user.click(screen.getAllByRole("button", { name: `Change ${label}` })[0]);
    const other = within(screen.getByRole("dialog", { name: label })).getByRole("button", {
      name: "Other",
    });
    expect(other).toHaveAttribute("aria-pressed", "true");
    await user.click(other);

    const form = within(screen.getByRole("dialog", { name: "Other" }));
    const rename = form.getByLabelText("Rename");
    expect(rename).toHaveValue("Silver flecks");
    fireEvent.change(rename, { target: { value: "  Mottled silver  " } });
    await user.click(form.getByRole("button", { name: "Save" }));

    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ [field]: "Mottled silver" }),
      { optimistic: true }
    );
  });

  it("saves Other as-is when the custom appearance value is blank", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab({
      header: { characterName: "Brother Corvus", hair: "Dyed (Blue)" },
    });

    await user.click(screen.getAllByRole("button", { name: "Change Hair" })[0]);
    const picker = within(screen.getByRole("dialog", { name: "Hair" }));
    expect(picker.getByRole("button", { name: "Dyed (any)" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    const other = picker.getByRole("button", { name: "Other" });
    expect(other).toHaveAttribute("aria-pressed", "false");
    await user.click(other);
    expect(screen.getByLabelText("Rename")).toHaveValue("");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ hair: "Other" }), {
      optimistic: true,
    });
  });

  it("prompts for a colour when picking a '(any)' skin option and combines it", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Skin" })[0]);
    await user.click(screen.getByText("Stained (any)"));
    const dialog = screen.getByRole("dialog", { name: "Stained" });
    const form = within(dialog).getByLabelText("Colour").closest("form");
    expect(dialog).toHaveClass(uiWidthSmall);
    expect(form).toHaveClass(uiCompactPopupBottomInset);
    expect(form?.parentElement).toHaveClass(uiCompactPopupTopPadding);
    const submit = within(dialog).getByRole("button", { name: "Save" });
    expect(submit.parentElement?.parentElement?.parentElement).toHaveClass(
      ...uiCompactPopupFooterPadding.split(" ")
    );
    expect(submit.nextElementSibling).toHaveTextContent("Cancel");
    fireEvent.change(screen.getByLabelText("Colour"), { target: { value: "Blue" } });
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ skin: "Stained (Blue)" }),
      { optimistic: true }
    );
  });

  it("uses the '(any)' option as-is when no colour is given", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Skin" })[0]);
    await user.click(screen.getByText("Stained (any)"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ skin: "Stained (any)" }),
      { optimistic: true }
    );
  });

  it("returns from the colour screen with the Close cross or Cancel, never a Back arrow", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Skin" })[0]);
    await user.click(screen.getByText("Stained (any)"));
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByText("Stained (any)")).toBeInTheDocument();
    await user.click(screen.getByText("Stained (any)"));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Stained (any)")).toBeInTheDocument();
  });
});
