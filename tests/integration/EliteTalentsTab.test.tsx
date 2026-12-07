import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom";
import { EliteTalentsTab } from "../../src/mechanics/eliteAdvances/EliteTalentsTab";
import type {
  EliteAdvancePurchase,
  ExperienceBlock,
  InsanityBlock,
  TalentsAndTraitsBlock,
} from "../../src/types/Character";
import { findPickerRow, getPickerRow } from "../utils/pickerRow";

const NO_EXPERIENCE: ExperienceBlock = { total: 0, spent: 0, ranks: [] };
const INSANITY: InsanityBlock = { points: 0, disorders: [] };
const EMPTY_TALENTS: TalentsAndTraitsBlock = { homeworld: "", talents: [], traits: [] };
const WITH_CULT: TalentsAndTraitsBlock = {
  ...EMPTY_TALENTS,
  eliteAdvances: [
    {
      uid: "redemption",
      eliteAdvanceId: "cult-of-the-red-redemption",
      name: "The Cult of the Red Redemption",
    },
  ],
};
const CULT: EliteAdvancePurchase = {
  source: "elite-package",
  cost: 100,
  sourceName: "The Cult of the Red Redemption",
  eliteAdvanceId: "cult-of-the-red-redemption",
};

function renderTab(props: Partial<React.ComponentProps<typeof EliteTalentsTab>> = {}) {
  const onUpdateCharacter = vi.fn(async () => true);
  render(
    <EliteTalentsTab
      talents={EMPTY_TALENTS}
      skills={[]}
      experience={NO_EXPERIENCE}
      insanity={INSANITY}
      editable
      onUpdateCharacter={onUpdateCharacter}
      {...props}
    />
  );
  return { onUpdateCharacter };
}

describe("EliteTalentsTab owned cards", () => {
  it("shows an Elite-bought talent and removes it after confirmation", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({
      talents: {
        ...EMPTY_TALENTS,
        talents: [
          {
            uid: "hatred",
            talentId: "hatred",
            name: "Hatred (Heretics)",
            specialisation: "Heretics",
            eliteAdvancePurchase: CULT,
          },
          { uid: "other", talentId: "flagellant", name: "Flagellant" },
        ],
      },
    });

    expect(screen.getByText("Hatred (Heretics)")).toBeInTheDocument();
    expect(screen.queryByText("Flagellant")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove Hatred (Heretics)" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Remove Talent" })).getByRole("button", {
        name: "Remove",
      })
    );

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: [expect.objectContaining({ uid: "other" })],
        }),
      })
    );
  });

  it("shows an Elite-bought weapon training group and removes only that group", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({
      weaponTraining: {
        trained: ["basic-flame", "basic-las"],
        exoticWeapons: [],
        eliteAdvancePurchases: { "basic-flame": CULT },
      },
    });

    expect(screen.getByText("Basic Weapon Training (Flame)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove Basic Weapon Training (Flame)" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Remove Talent" })).getByRole("button", {
        name: "Remove",
      })
    );

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      weaponTraining: expect.objectContaining({ trained: ["basic-las"] }),
    });
  });

  it("explains how to free a talent that is linked to psychic powers", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({
      talents: {
        ...EMPTY_TALENTS,
        talents: [
          {
            uid: "linked",
            talentId: "hatred",
            name: "Hatred (Mutants)",
            eliteAdvancePurchase: CULT,
          },
        ],
      },
      psychic: {
        psyRating: 1,
        minorPowers: [{ id: "p", name: "Power", known: true, psyRatingTalentEntryUid: "linked" }],
        majorPowers: [],
      },
    });

    await user.click(screen.getByRole("button", { name: "Remove Hatred (Mutants)" }));

    expect(
      await screen.findByText(/Remove those powers on the Psychic page first/)
    ).toBeInTheDocument();
    expect(onUpdateCharacter).not.toHaveBeenCalled();
  });
});

// Every card of both lists is built, so a full run under load needs more than the default 5 seconds.
describe("EliteTalentsTab pop-up", { timeout: 90_000 }, () => {
  it("buys an Unlocked weapon training group on tap", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({
      talents: WITH_CULT,
      weaponTraining: { trained: [], exoticWeapons: [] },
      career: "Adept",
      rank: "Scribe",
    });

    await user.click(screen.getByRole("button", { name: "Add Elite Talent" }));
    const picker = screen.getByRole("dialog", { name: "Add Elite Talent" });
    expect(within(picker).getByRole("tab", { name: "Unlocked" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await user.click(getPickerRow(picker, "Basic Weapon Training (Flame)"));

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      weaponTraining: expect.objectContaining({
        trained: ["basic-flame"],
        xpPurchases: { "basic-flame": expect.objectContaining({ cost: 200 }) },
        eliteAdvancePurchases: {
          "basic-flame": expect.objectContaining({
            source: "elite-package",
            eliteAdvanceId: "cult-of-the-red-redemption",
          }),
        },
      }),
    });
  });

  it("keeps what Unlocked offers out of All, and hides the Unlocked choices inside a talent with choices", async () => {
    const user = userEvent.setup();
    renderTab({ talents: WITH_CULT, isDM: true });

    await user.click(screen.getByRole("button", { name: "Add Elite Talent" }));
    await user.click(screen.getByRole("tab", { name: "All" }));
    const picker = screen.getByRole("dialog", { name: "Add Elite Talent" });
    const allPanel = within(picker).getByRole("tabpanel", { name: "All" });
    const unlockedPanel = within(picker).getByRole("tabpanel", { name: "Unlocked" });
    expect(getPickerRow(allPanel, "Pure Faith")).toBeInTheDocument();
    expect(findPickerRow(allPanel, "Battle Rage")).toBeUndefined();
    expect(getPickerRow(unlockedPanel, "Battle Rage")).toBeInTheDocument();

    await user.click(getPickerRow(allPanel, "Hatred"));

    expect(screen.queryByText("Heretics")).not.toBeInTheDocument();
    expect(screen.getByText("Daemons")).toBeInTheDocument();
  });

  it("lets players look at the All list but not buy from it", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab();

    await user.click(screen.getByRole("button", { name: "Add Elite Talent" }));
    await user.click(screen.getByRole("tab", { name: "All" }));

    expect(
      screen.queryByRole("button", { name: "Select Air of Authority" })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Expand Air of Authority details" }));
    expect(screen.queryByRole("dialog", { name: "Buy Air of Authority" })).not.toBeInTheDocument();
    expect(onUpdateCharacter).not.toHaveBeenCalled();
  });

  it("opens the normal acquisition form before a DM-priced talent is saved", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ isDM: true, willpowerBonus: 4 });

    await user.click(screen.getByRole("button", { name: "Add Elite Talent" }));
    await user.click(screen.getByRole("tab", { name: "All" }));
    await user.click(screen.getByRole("button", { name: "Select Touched by the Fates" }));
    const costForm = screen.getByRole("dialog", { name: "Buy Touched by the Fates" });
    await user.type(within(costForm).getByRole("textbox"), "200");
    await user.click(within(costForm).getByRole("button", { name: "Buy Touched by the Fates" }));

    expect(
      screen.getByRole("dialog", { name: "Touched by the Fates Acquisition" })
    ).toBeInTheDocument();
    expect(onUpdateCharacter).not.toHaveBeenCalled();
  });

  // This test takes about 7 seconds alone, because every key typed redraws the hidden Unlocked and All lists.
  it("saves a DM-priced talent after its acquisition form is completed", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ isDM: true, willpowerBonus: 5 });

    await user.click(screen.getByRole("button", { name: "Add Elite Talent" }));
    await user.click(screen.getByRole("tab", { name: "All" }));
    await user.click(screen.getByRole("button", { name: "Select Touched by the Fates" }));
    const costForm = screen.getByRole("dialog", { name: "Buy Touched by the Fates" });
    await user.type(within(costForm).getByRole("textbox"), "50");
    await user.click(within(costForm).getByRole("button", { name: "Buy Touched by the Fates" }));
    await screen.findByRole("dialog", { name: "Touched by the Fates Acquisition" });
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Apply and add Talent" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: [expect.objectContaining({ talentId: "touched-by-the-fates" })],
        }),
      })
    );
  }, 30_000);

  it("saves a DM-priced Psychic talent bought from the All list", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ isDM: true });

    await user.click(screen.getByRole("button", { name: "Add Elite Talent" }));
    await user.click(screen.getByRole("tab", { name: "All" }));
    await user.click(screen.getByRole("button", { name: "Select Minor Psychic Power" }));
    const costForm = screen.getByRole("dialog", { name: "Buy Minor Psychic Power" });
    await user.type(within(costForm).getByRole("textbox"), "100");
    await user.click(within(costForm).getByRole("button", { name: "Buy Minor Psychic Power" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: [expect.objectContaining({ talentId: "minor-psychic-power" })],
        }),
      })
    );
  });

  it("lets the DM buy an All-list talent for 0 XP", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ isDM: true });

    await user.click(screen.getByRole("button", { name: "Add Elite Talent" }));
    await user.click(screen.getByRole("tab", { name: "All" }));
    await user.click(screen.getByRole("button", { name: "Select Air of Authority" }));
    const costForm = screen.getByRole("dialog", { name: "Buy Air of Authority" });
    await user.type(within(costForm).getByRole("textbox"), "0");
    await user.click(within(costForm).getByRole("button", { name: "Buy Air of Authority" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith(
      expect.objectContaining({
        talentsAndTraits: expect.objectContaining({
          talents: [
            expect.objectContaining({
              talentId: "air-of-authority",
              xpPurchase: expect.objectContaining({ cost: 0 }),
              eliteAdvancePurchase: expect.objectContaining({ source: "gm-approved" }),
            }),
          ],
        }),
      })
    );
  });
});

describe("EliteTalentsTab talents bought more than once", () => {
  const HATRED_TWICE: TalentsAndTraitsBlock = {
    ...EMPTY_TALENTS,
    talents: [
      {
        uid: "h1",
        talentId: "hatred",
        name: "Hatred (Heretics)",
        specialisation: "Heretics",
        eliteAdvancePurchase: CULT,
      },
      {
        uid: "h2",
        talentId: "hatred",
        name: "Hatred (Mutants)",
        specialisation: "Mutants",
        eliteAdvancePurchase: CULT,
      },
    ],
  };

  it("gathers them under one card named after the talent", async () => {
    const user = userEvent.setup();
    renderTab({ talents: HATRED_TWICE });

    expect(screen.queryByText("Hatred (Heretics)")).not.toBeInTheDocument();
    expect(screen.queryByText("Hatred (Mutants)")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Expand Hatred details" }));

    expect(screen.getByText("Hatred (Heretics)")).toBeInTheDocument();
    expect(screen.getByText("Hatred (Mutants)")).toBeInTheDocument();
  });

  it("shows a talent bought once as its own card, not under a group", () => {
    renderTab({
      talents: { ...EMPTY_TALENTS, talents: [HATRED_TWICE.talents[0]] },
    });

    expect(screen.getByText("Hatred (Heretics)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Expand Hatred details" })).not.toBeInTheDocument();
  });
});

describe("EliteTalentsTab Unlocked talent offered more than once", { timeout: 90_000 }, () => {
  async function openUnlocked() {
    const user = userEvent.setup();
    renderTab({ talents: WITH_CULT });
    await user.click(screen.getByRole("button", { name: "Add Elite Talent" }));
    return { user, picker: screen.getByRole("dialog", { name: "Add Elite Talent" }) };
  }

  it("shows the talent as one row named after it, not as one card for each choice", async () => {
    const { picker } = await openUnlocked();

    expect(within(picker).getAllByRole("button", { name: "Hatred" }).length).toBeGreaterThan(0);
    expect(within(picker).queryByText("Heretics")).not.toBeInTheDocument();
    expect(within(picker).queryByText("Mutants")).not.toBeInTheDocument();
    expect(within(picker).queryByText("Psykers")).not.toBeInTheDocument();
  });

  it("opens its choices in a window of their own, each named by its choice", async () => {
    const { user, picker } = await openUnlocked();

    await user.click(within(picker).getAllByRole("button", { name: "Hatred" })[0]);
    const choices = screen.getByRole("dialog", { name: "Hatred" });

    expect(within(choices).getByRole("button", { name: "Back" })).toBeInTheDocument();
    for (const choice of ["Heretics", "Mutants", "Psykers"]) {
      expect(getPickerRow(choices, choice)).toBeInTheDocument();
    }
  });

  it("goes back from the choices to the list with Back", async () => {
    const { user, picker } = await openUnlocked();
    await user.click(within(picker).getAllByRole("button", { name: "Hatred" })[0]);

    await user.click(
      within(screen.getByRole("dialog", { name: "Hatred" })).getByRole("button", { name: "Back" })
    );

    expect(screen.queryByRole("dialog", { name: "Hatred" })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("dialog", { name: "Add Elite Talent" })).getAllByRole("button", {
        name: "Hatred",
      }).length
    ).toBeGreaterThan(0);
  });
});
