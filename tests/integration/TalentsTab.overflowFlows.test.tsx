import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { useState } from "react";
import { TalentsTab } from "../../src/mechanics/talents/TalentsTab";
import { openAllEntryCards } from "../utils/entryCard";
import type {
  EliteAdvancePurchase,
  PsychicBlock,
  TalentsAndTraitsBlock,
} from "../../src/types/Character";

const emptyPsychic: PsychicBlock = { psyRating: 0, minorPowers: [], majorPowers: [] };

function makeTalents(): TalentsAndTraitsBlock {
  return { homeworld: "", talents: [], traits: [] };
}

// Neither "Touched by the Fates" nor "Minor Psychic Power" are on Guardsman's
// real career table at all, so for a Guardsman character they can only be bought
// on the Elite Talents page, never from these pickers.
function StatefulTalentsTab() {
  const [talents, setTalents] = useState(makeTalents());
  return (
    <TalentsTab
      talents={talents}
      career="Guardsman"
      rank="Conscript"
      psychic={emptyPsychic}
      editable
      isDM
      onUpdateCharacter={(partial) => {
        if (partial.talentsAndTraits) setTalents(partial.talentsAndTraits);
        return Promise.resolve(true);
      }}
      willpowerBonus={5}
    />
  );
}

const ELITE_PURCHASE: EliteAdvancePurchase = {
  source: "elite-package",
  cost: 100,
  sourceName: "The Cult of the Red Redemption",
  eliteAdvanceId: "cult-of-the-red-redemption",
};

describe("TalentsTab Elite-bought removal", () => {
  it("refuses to remove a talent an Elite Advance bought and names the Elite Talents page", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    render(
      <TalentsTab
        talents={{
          ...makeTalents(),
          talents: [
            {
              uid: "hatred",
              talentId: "hatred",
              name: "Hatred (Heretics)",
              specialisation: "Heretics",
              eliteAdvancePurchase: ELITE_PURCHASE,
            },
          ],
        }}
        career="Guardsman"
        rank="Conscript"
        psychic={emptyPsychic}
        editable
        onUpdateCharacter={onUpdateCharacter}
        willpowerBonus={5}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Remove Hatred (Heretics)" })[0]);

    const dialog = screen.getByRole("dialog", { name: "Cannot Remove Talent" });
    expect(within(dialog).getByText(/Elite Talents page/)).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
    expect(onUpdateCharacter).not.toHaveBeenCalled();
  });

  it("refuses to remove an Elite-bought talent inside a grouped card", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    render(
      <TalentsTab
        talents={{
          ...makeTalents(),
          talents: [
            {
              uid: "hatred-heretics",
              talentId: "hatred",
              name: "Hatred (Heretics)",
              specialisation: "Heretics",
              eliteAdvancePurchase: ELITE_PURCHASE,
            },
            {
              uid: "hatred-daemons",
              talentId: "hatred",
              name: "Hatred (Daemons)",
              specialisation: "Daemons",
            },
          ],
        }}
        career="Guardsman"
        rank="Conscript"
        psychic={emptyPsychic}
        editable
        onUpdateCharacter={onUpdateCharacter}
        willpowerBonus={5}
      />
    );
    openAllEntryCards();

    await user.click(screen.getAllByRole("button", { name: "Remove Hatred (Heretics)" })[0]);
    expect(screen.getByRole("dialog", { name: "Cannot Remove Talent" })).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Close" })[0]);

    await user.click(screen.getAllByRole("button", { name: "Remove Hatred (Daemons)" })[0]);
    expect(screen.getByRole("dialog", { name: "Remove Talent" })).toBeInTheDocument();
    expect(onUpdateCharacter).not.toHaveBeenCalled();
  });

  it("still lets a talent bought another way be removed", async () => {
    const user = userEvent.setup();
    const onUpdateCharacter = vi.fn();
    render(
      <TalentsTab
        talents={{
          ...makeTalents(),
          talents: [
            {
              uid: "hatred",
              talentId: "hatred",
              name: "Hatred (Heretics)",
              specialisation: "Heretics",
            },
          ],
        }}
        career="Guardsman"
        rank="Conscript"
        psychic={emptyPsychic}
        editable
        onUpdateCharacter={onUpdateCharacter}
        willpowerBonus={5}
      />
    );

    await user.click(screen.getAllByRole("button", { name: "Remove Hatred (Heretics)" })[0]);

    expect(screen.getByRole("dialog", { name: "Remove Talent" })).toBeInTheDocument();
  });
});

describe("TalentsTab pickers", () => {
  it("lists only the career's Talents in Add Talent, with no Show all button for the DM", async () => {
    const user = userEvent.setup();
    render(<StatefulTalentsTab />);
    await user.click(screen.getAllByRole("button", { name: "Add Talent" })[0]);

    const dialog = screen.getByRole("dialog", { name: "Add Talent" });
    expect(within(dialog).queryByRole("button", { name: /Show all/i })).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Touched by the Fates")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Minor Psychic Power")).not.toBeInTheDocument();
  });

  it("lists only the career's Faith Talents in Add Faith Talent, with no Show all button for the DM", async () => {
    const user = userEvent.setup();
    render(<StatefulTalentsTab />);
    await user.click(screen.getByRole("button", { name: "Add Faith Talent" }));

    const dialog = screen.getByRole("dialog", { name: "Add Faith Talent" });
    expect(within(dialog).queryByRole("button", { name: /Show all/i })).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Blessed Ignorance")).not.toBeInTheDocument();
  });
});
