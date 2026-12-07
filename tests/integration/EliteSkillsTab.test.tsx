import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom";
import { EliteSkillsTab } from "../../src/mechanics/eliteAdvances/EliteSkillsTab";
import type {
  CharField,
  Characteristics,
  EliteAdvancePurchase,
  ExperienceBlock,
  SkillEntry,
  TalentsAndTraitsBlock,
} from "../../src/types/Character";
import { getSkillDefinition } from "../../src/utils/skillUtils";
import { openAllEntryCards, openPickerCard } from "../utils/entryCard";
import { findPickerRow, getPickerRow } from "../utils/pickerRow";

const getCharField = (_key: keyof Characteristics): CharField => ({ base: 30, advances: 0 });
const NO_EXPERIENCE: ExperienceBlock = { total: 0, spent: 0, ranks: [] };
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

function secretTongue(level: SkillEntry["level"], extra: Partial<SkillEntry> = {}): SkillEntry {
  return { ...getSkillDefinition("secret-tongue-redemption")!, level, ...extra };
}

const TWO_TIERS = secretTongue("+10", {
  xpPurchases: { trained: { cost: 100 } as never, "+10": { cost: 100 } as never },
  eliteAdvancePurchases: { trained: CULT, "+10": CULT },
});

function renderTab(props: Partial<React.ComponentProps<typeof EliteSkillsTab>> = {}) {
  const onUpdateCharacter = vi.fn(async () => true);
  render(
    <EliteSkillsTab
      skills={[]}
      talents={EMPTY_TALENTS}
      experience={NO_EXPERIENCE}
      editable
      getCharField={getCharField}
      onUpdateCharacter={onUpdateCharacter}
      {...props}
    />
  );
  return { onUpdateCharacter };
}

describe("EliteSkillsTab owned cards", () => {
  it("shows one card for each Elite-bought tier, like the skill card but with no Upgrade or Downgrade", () => {
    renderTab({ skills: [TWO_TIERS], talents: WITH_CULT });

    fireEvent.click(screen.getByRole("button", { name: "Expand Secret Tongue details" }));
    expect(screen.getAllByText("Secret Tongue (the Redemption)")).toHaveLength(2);
    openAllEntryCards();
    expect(screen.getAllByText("Trained")).not.toHaveLength(0);
    expect(screen.getAllByText("+10")).not.toHaveLength(0);
    expect(screen.getAllByText("The Cult of the Red Redemption (Elite Advance)")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /Upgrade/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Downgrade/ })).not.toBeInTheDocument();
  });

  it("explains what to do before a lower tier can be removed", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ skills: [TWO_TIERS], talents: WITH_CULT });

    await user.click(screen.getByRole("button", { name: "Expand Secret Tongue details" }));
    await user.click(
      screen.getAllByRole("button", { name: "Remove Secret Tongue (the Redemption)" })[0]
    );

    expect(await screen.findByText(/Step 1:/)).toBeInTheDocument();
    expect(onUpdateCharacter).not.toHaveBeenCalled();
  });

  it("removes only the top Elite tier after confirmation", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ skills: [TWO_TIERS], talents: EMPTY_TALENTS });

    await user.click(screen.getByRole("button", { name: "Expand Secret Tongue details" }));
    await user.click(
      screen.getAllByRole("button", { name: "Remove Secret Tongue (the Redemption)" })[1]
    );
    await user.click(
      within(screen.getByRole("dialog", { name: "Remove Skill" })).getByRole("button", {
        name: "Remove",
      })
    );

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      skills: [expect.objectContaining({ level: "trained" })],
    });
  });
});

// Every card of both lists is built, so a full run under load needs more than the default 5 seconds.
describe("EliteSkillsTab pop-up", { timeout: 30_000 }, () => {
  it("buys an Unlocked skill on tap with no confirmation", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ talents: WITH_CULT });

    await user.click(screen.getByRole("button", { name: "Add Elite Skill" }));
    const picker = screen.getByRole("dialog", { name: "Add Elite Skill" });
    expect(within(picker).getByRole("tab", { name: "Unlocked" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await user.click(within(picker).getAllByRole("button", { name: "Secret Tongue" })[0]);
    const family = screen.getByRole("dialog", { name: "Secret Tongue" });
    expect(within(family).queryByText("100 XP")).not.toBeInTheDocument();
    await user.click(within(family).getByRole("button", { name: "Expand the Redemption details" }));
    expect(within(family).getByText("100 XP")).toBeInTheDocument();
    await user.click(getPickerRow(family, "the Redemption"));

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      skills: [
        expect.objectContaining({
          id: "secret-tongue-redemption",
          level: "+10",
          eliteAdvancePurchases: {
            "+10": expect.objectContaining({
              source: "elite-package",
              eliteAdvanceId: "cult-of-the-red-redemption",
            }),
          },
        }),
      ],
    });
  });

  it("shows the skill's current total on its pop-up card, not a dash", async () => {
    const user = userEvent.setup();
    renderTab({ talents: WITH_CULT, isDM: true });

    await user.click(screen.getByRole("button", { name: "Add Elite Skill" }));
    const picker = screen.getByRole("dialog", { name: "Add Elite Skill" });
    await user.click(within(picker).getAllByRole("button", { name: "Secret Tongue" })[0]);
    const family = screen.getByRole("dialog", { name: "Secret Tongue" });
    const unlockedCard = openPickerCard(family, "the Redemption");
    expect(within(unlockedCard).getByLabelText(/ \d+$/)).toBeInTheDocument();
    expect(within(unlockedCard).queryByText(/—/)).not.toBeInTheDocument();
    await user.click(within(family).getByRole("button", { name: "Back" }));

    await user.click(screen.getByRole("tab", { name: "All" }));
    const allCard = openPickerCard(picker, "Acrobatics");
    expect(within(allCard).getByLabelText(/ \d+$/)).toBeInTheDocument();
    expect(within(allCard).queryByText(/—/)).not.toBeInTheDocument();
  });

  it("leaves what Unlocked offers out of the All list", async () => {
    const user = userEvent.setup();
    renderTab({ talents: WITH_CULT, isDM: true });

    await user.click(screen.getByRole("button", { name: "Add Elite Skill" }));
    await user.click(screen.getByRole("tab", { name: "All" }));
    const picker = screen.getByRole("dialog", { name: "Add Elite Skill" });
    const allPanel = within(picker).getByRole("tabpanel", { name: "All" });
    const unlockedPanel = within(picker).getByRole("tabpanel", { name: "Unlocked" });

    expect(getPickerRow(allPanel, "Acrobatics")).toBeInTheDocument();
    expect(findPickerRow(allPanel, "Secret Tongue (the Redemption)")).toBeUndefined();
    expect(
      within(unlockedPanel).getAllByRole("button", { name: "Secret Tongue" }).length
    ).toBeGreaterThan(0);
    expect(unlockedPanel).toHaveClass("hidden");
  });

  it("lets players look at the All list but not buy from it", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab();

    await user.click(screen.getByRole("button", { name: "Add Elite Skill" }));
    await user.click(screen.getByRole("tab", { name: "All" }));

    expect(screen.queryByRole("button", { name: "Select Acrobatics" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Expand Acrobatics details" }));
    expect(screen.queryByRole("dialog", { name: "Buy Acrobatics" })).not.toBeInTheDocument();
    expect(onUpdateCharacter).not.toHaveBeenCalled();
  });

  it("lets the DM buy a skill from All for a typed cost", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ isDM: true });

    await user.click(screen.getByRole("button", { name: "Add Elite Skill" }));
    await user.click(screen.getByRole("tab", { name: "All" }));
    await user.click(screen.getByRole("button", { name: "Select Acrobatics" }));
    const costForm = screen.getByRole("dialog", { name: "Buy Acrobatics" });
    await user.type(within(costForm).getByRole("textbox"), "0");
    await user.click(within(costForm).getByRole("button", { name: "Buy Acrobatics" }));

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      skills: [
        expect.objectContaining({
          id: "acrobatics",
          level: "trained",
          xpPurchases: { trained: expect.objectContaining({ cost: 0 }) },
          eliteAdvancePurchases: {
            trained: expect.objectContaining({ source: "gm-approved", cost: 0 }),
          },
        }),
      ],
    });
  });
});

describe("EliteSkillsTab families", { timeout: 30_000 }, () => {
  const FAMILY = getSkillDefinition("secret-tongue-redemption")!.category;

  it("gathers the tiers of one family under a single family card on the page", async () => {
    const user = userEvent.setup();
    renderTab({ skills: [TWO_TIERS], talents: WITH_CULT });

    expect(screen.queryByText("Secret Tongue (the Redemption)")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: `Expand ${FAMILY} details` }));

    expect(screen.getAllByText("Secret Tongue (the Redemption)")).toHaveLength(2);
  });

  it("shows a family in the pop-up as one row named after it, not as its skills", async () => {
    const user = userEvent.setup();
    renderTab({ talents: WITH_CULT });

    await user.click(screen.getByRole("button", { name: "Add Elite Skill" }));
    const picker = screen.getByRole("dialog", { name: "Add Elite Skill" });

    expect(within(picker).getAllByRole("button", { name: FAMILY }).length).toBeGreaterThan(0);
    expect(findPickerRow(picker, "Secret Tongue (the Redemption)")).toBeUndefined();
  });

  it("opens a family's skills in a window of their own, with the family name cut from each", async () => {
    const user = userEvent.setup();
    const { onUpdateCharacter } = renderTab({ talents: WITH_CULT });

    await user.click(screen.getByRole("button", { name: "Add Elite Skill" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Add Elite Skill" })).getAllByRole("button", {
        name: FAMILY,
      })[0]
    );
    const family = screen.getByRole("dialog", { name: FAMILY });

    expect(within(family).getByRole("button", { name: "Back" })).toBeInTheDocument();
    await user.click(getPickerRow(family, "the Redemption"));

    expect(onUpdateCharacter).toHaveBeenCalledWith({
      skills: [expect.objectContaining({ id: "secret-tongue-redemption", level: "+10" })],
    });
  });

  it("goes back from a family to the list with Back", async () => {
    const user = userEvent.setup();
    renderTab({ talents: WITH_CULT });

    await user.click(screen.getByRole("button", { name: "Add Elite Skill" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Add Elite Skill" })).getAllByRole("button", {
        name: FAMILY,
      })[0]
    );
    await user.click(
      within(screen.getByRole("dialog", { name: FAMILY })).getByRole("button", { name: "Back" })
    );

    expect(screen.queryByRole("dialog", { name: FAMILY })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("dialog", { name: "Add Elite Skill" })).getAllByRole("button", {
        name: FAMILY,
      })[0]
    ).toBeInTheDocument();
  });
});
