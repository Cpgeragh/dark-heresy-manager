import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { TalentsTab } from "../../src/mechanics/talents/TalentsTab";
import { TraitsTab } from "../../src/mechanics/traits/TraitsTab";
import { ToastProvider } from "../../src/components/Toast";
import type { PsychicBlock, TalentsAndTraitsBlock } from "../../src/types/Character";
import { openPickerCard } from "../utils/entryCard";

const emptyPsychic: PsychicBlock = { psyRating: 0, minorPowers: [], majorPowers: [] };

function makeTalents(): TalentsAndTraitsBlock {
  return { homeworld: "", talents: [], traits: [] };
}

// These tests draw a picker of hundreds of cards, so they take about 2 seconds alone and longer while the whole suite runs.
vi.setConfig({ testTimeout: 30_000 });

describe("TalentsTab and TraitsTab, career/rank wiring into the picker", () => {
  it("passes career and rank down so a real Guardsman cost actually shows in the Talent picker", async () => {
    const user = userEvent.setup();
    render(
      <TalentsTab
        talents={makeTalents()}
        career="Guardsman"
        rank="Conscript"
        psychic={emptyPsychic}
        editable
        onUpdateCharacter={vi.fn().mockResolvedValue(true)}
      />
    );
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Add Talent" });
    const card = openPickerCard(dialog, "Sound Constitution");
    expect(within(card).getByText("100 XP: 3 left")).toBeInTheDocument();
  });

  it("does not show any real cost when no career is passed at all", async () => {
    const user = userEvent.setup();
    render(
      <TalentsTab
        talents={makeTalents()}
        psychic={emptyPsychic}
        editable
        onUpdateCharacter={vi.fn().mockResolvedValue(true)}
      />
    );
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Add Talent" });
    const card = openPickerCard(dialog, "Sound Constitution");
    expect(within(card).queryByText(/XP$/)).not.toBeInTheDocument();
  });

  it("uses the selected Alternate Rank table in the Faith Talent picker", async () => {
    const user = userEvent.setup();
    render(
      <TalentsTab
        talents={makeTalents()}
        career="Cleric"
        rank="Preacher"
        alternateRanks={[
          {
            alternateRankId: "black-priest-of-maccabeus",
            replacedRankId: "preacher",
            takenAtTier: 4,
          },
        ]}
        psychic={emptyPsychic}
        editable
        onUpdateCharacter={vi.fn().mockResolvedValue(true)}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Add Faith Talent" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Add Faith Talent" });
    const pureFaith = openPickerCard(dialog, "Pure Faith");
    expect(within(pureFaith).getByText("300 XP")).toBeInTheDocument();
    const purgeTheUnclean = openPickerCard(dialog, "Purge the Unclean");
    expect(within(purgeTheUnclean).getByText("300 XP")).toBeInTheDocument();
  });

  it("passes career and rank down into the Trait picker too", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <TraitsTab
          talents={makeTalents()}
          career="Adept"
          rank="Sage Logister"
          editable
          isDM
          onUpdateCharacter={vi.fn().mockResolvedValue(true)}
        />
      </ToastProvider>
    );
    await user.click(screen.getAllByRole("button", { name: "Add Trait" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Add Trait" });
    const unlocked = within(within(dialog).getByRole("tabpanel", { name: "Unlocked" }));
    expect(
      unlocked.getByRole("button", { name: "Select Unnatural Characteristic" })
    ).toBeInTheDocument();
  });

  it("gives Traits an All tab that holds every other trait, manual-cost only", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <TraitsTab
          talents={makeTalents()}
          career="Adept"
          rank="Sage Logister"
          editable
          isDM
          onUpdateCharacter={vi.fn().mockResolvedValue(true)}
        />
      </ToastProvider>
    );
    await user.click(screen.getAllByRole("button", { name: "Add Trait" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Add Trait" });
    const unlocked = within(within(dialog).getByRole("tabpanel", { name: "Unlocked" }));
    expect(unlocked.queryByText("Strange Physiology")).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("tab", { name: "All" }));
    await user.click(
      within(within(dialog).getByRole("tabpanel", { name: "All" })).getByRole("button", {
        name: "Select Strange Physiology",
      })
    );
    expect(screen.getByText("XP Cost")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("0"), "50");
    await user.click(screen.getByRole("button", { name: "Buy Strange Physiology" }));

    expect(screen.getAllByText("Strange Physiology").length).toBeGreaterThan(0);
  });

  it("hides the choices Unlocked already offers inside a trait with choices on the All tab", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <TraitsTab
          talents={makeTalents()}
          career="Adept"
          rank="Sage Logister"
          editable
          isDM
          onUpdateCharacter={vi.fn().mockResolvedValue(true)}
        />
      </ToastProvider>
    );
    await user.click(screen.getAllByRole("button", { name: "Add Trait" })[0]);
    const picker = screen.getByRole("dialog", { name: "Add Trait" });

    await user.click(
      within(within(picker).getByRole("tabpanel", { name: "Unlocked" })).getByRole("button", {
        name: "Select Unnatural Characteristic",
      })
    );
    const unlockedChoices = within(screen.getAllByRole("dialog").at(-1)!)
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label") ?? button.textContent ?? "")
      .filter((text) => text !== "" && text !== "Close" && text !== "Back");
    expect(unlockedChoices.length).toBeGreaterThan(0);
    await user.click(
      within(screen.getByRole("dialog", { name: "Characteristic" })).getAllByRole("button", {
        name: /^(Back|Close)$/,
      })[0]
    );

    await user.click(
      within(screen.getByRole("dialog", { name: "Add Trait" })).getByRole("tab", { name: "All" })
    );
    await user.click(
      within(screen.getByRole("tabpanel", { name: "All" })).getByRole("button", {
        name: "Select Unnatural Characteristic",
      })
    );
    const allChoices = within(screen.getAllByRole("dialog").at(-1)!)
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label") ?? button.textContent ?? "")
      .filter((text) => text !== "" && text !== "Close" && text !== "Back");

    expect(allChoices.length).toBeGreaterThan(0);
    for (const choice of unlockedChoices) {
      expect(allChoices.some((text) => text.startsWith(choice.split(/\s{2,}|\d/)[0]))).toBe(false);
    }
  });

  it("still triggers the acquisition flow for a Trait bought through manual-cost on the All tab", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <TraitsTab
          talents={makeTalents()}
          career="Adept"
          rank="Sage Logister"
          editable
          isDM
          onUpdateCharacter={vi.fn().mockResolvedValue(true)}
        />
      </ToastProvider>
    );
    await user.click(screen.getAllByRole("button", { name: "Add Trait" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Add Trait" });
    await user.click(within(dialog).getByRole("tab", { name: "All" }));
    await user.click(
      within(within(dialog).getByRole("tabpanel", { name: "All" })).getByRole("button", {
        name: "Select Soul-bound",
      })
    );
    await user.type(screen.getByPlaceholderText("0"), "50");
    await user.click(screen.getByRole("button", { name: "Buy Soul-bound" }));

    expect(
      await screen.findByRole("dialog", { name: "Soul-Bound Acquisition" })
    ).toBeInTheDocument();
  });
});
