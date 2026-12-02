// tests/integration/BackgroundTab.test.tsx
import { describe, it, expect, vi } from "vitest";
import { act, render, screen, within, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { BackgroundTab } from "../../src/pages/CharacterSheet/BackgroundTab";
import type { CharacterHeader, TalentsAndTraitsBlock } from "../../src/types/Character";

function renderTab(props: Partial<React.ComponentProps<typeof BackgroundTab>> = {}) {
  const onUpdateHeader = vi.fn();
  const onUpdateTalents = vi.fn();
  const onUpdateExperience = vi.fn();
  const onUpdateInsanity = vi.fn();
  const onUpdateCybernetics = vi.fn();
  const header: CharacterHeader = { characterName: "Brother Corvus" };
  const talents: TalentsAndTraitsBlock = { homeworld: "", talents: [], traits: [] };
  render(
    <BackgroundTab
      header={header}
      talents={talents}
      editable
      playerName="Cormac"
      hasLivePlayerName={false}
      playerNameProfileUnresolved={false}
      onUpdateHeader={onUpdateHeader}
      onUpdateTalents={onUpdateTalents}
      onUpdateCharacter={async (partial) => {
        if (partial.header) onUpdateHeader(partial.header);
        if (partial.talentsAndTraits) onUpdateTalents(partial.talentsAndTraits);
        if (partial.experience) onUpdateExperience(partial.experience);
        if (partial.insanity) onUpdateInsanity(partial.insanity);
        if (partial.cybernetics) onUpdateCybernetics(partial.cybernetics);
        return true;
      }}
      {...props}
    />
  );
  return {
    onUpdateHeader,
    onUpdateTalents,
    onUpdateExperience,
    onUpdateInsanity,
    onUpdateCybernetics,
  };
}

describe("BackgroundTab", () => {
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

    expect(screen.getAllByText("Sell-Steel")).toHaveLength(2);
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
    await user.click(screen.getByRole("button", { name: "Show information about Conscript" }));
    const rankModal = screen.getByRole("dialog", { name: "Conscript" });
    expect(within(rankModal).getByText("Rank 1")).toBeInTheDocument();
    expect(within(rankModal).getByText("0–499")).toBeInTheDocument();
  });

  it("adds the selected homeworld's career text to the existing career modal", async () => {
    const user = userEvent.setup();
    renderTab({
      header: { characterName: "Brother Corvus", career: "Adept" },
      talents: { homeworld: "forge-world", talents: [], traits: [] },
    });

    await user.click(screen.getByRole("button", { name: "Show information about Adept" }));

    const modal = screen.getByRole("dialog", { name: "Adept" });
    expect(within(modal).getByText("Forge World Adepts")).toBeInTheDocument();
    expect(
      within(modal).getByText(/Forge world Adepts toil among the gathered wisdom/)
    ).toBeInTheDocument();
  });

  it("keeps the Career selector unavailable until a Homeworld is selected", () => {
    renderTab();
    expect(screen.getByRole("button", { name: "Select Career" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Select Rank" })).not.toBeInTheDocument();
  });

  it("selects a divination from the reference list", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();

    await user.click(screen.getByRole("button", { name: "Select Divination" }));
    await user.click(screen.getByText("“Trust in your fear.”"));

    expect(onUpdateHeader).toHaveBeenCalledWith(
      expect.objectContaining({ divination: "Trust in your fear." }),
      { optimistic: true }
    );
  });

  it("shows the selected divination effect", async () => {
    const user = userEvent.setup();
    renderTab({
      header: {
        characterName: "Brother Corvus",
        divination: "Trust in your fear.",
      },
    });

    await user.click(
      screen.getByRole("button", {
        name: "Show information about Trust in your fear.",
      })
    );
    expect(screen.getByText("Increase Agility by +2 and gain 1 Fate Point.")).toBeInTheDocument();
  });

  it("shows a placeholder when no homeworld is selected", () => {
    renderTab();
    expect(screen.getByText("— Select homeworld —")).toBeInTheDocument();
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

    await user.click(screen.getAllByRole("button", { name: "Remove Bald" })[0]);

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
    const description = screen.getAllByLabelText("Description")[0];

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
    await user.click(screen.getByRole("button", { name: "Use This" }));
    expect(onUpdateHeader).toHaveBeenCalledWith(expect.objectContaining({ gender: "Other" }), {
      optimistic: true,
    });
  });

  it("lets a custom name be typed for Other", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Gender" })[0]);
    await user.click(screen.getByRole("button", { name: "Other" }));
    fireEvent.change(screen.getByLabelText("Rename"), { target: { value: "Non-binary" } });
    await user.click(screen.getByRole("button", { name: "Use This" }));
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

  it("lists skin options alphabetically", async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Skin" })[0]);
    const modal = screen.getByRole("dialog", { name: "Skin" });
    const rows = within(modal)
      .getAllByRole("button")
      .map((el) => el.textContent);
    expect(rows).toEqual([...rows].sort((a, b) => (a ?? "").localeCompare(b ?? "")));
  });

  it("prompts for a colour when picking a '(any)' skin option and combines it", async () => {
    const user = userEvent.setup();
    const { onUpdateHeader } = renderTab();
    await user.click(screen.getAllByRole("button", { name: "Select Skin" })[0]);
    await user.click(screen.getByText("Stained (any)"));
    fireEvent.change(screen.getByLabelText("Colour"), { target: { value: "Blue" } });
    await user.click(screen.getByRole("button", { name: "Use This" }));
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
    await user.click(screen.getByRole("button", { name: "Use This" }));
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
