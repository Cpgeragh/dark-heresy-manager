// tests/integration/SkillRowPicker.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { SkillRow } from "../../src/pages/CharacterSheet/SkillsTab/SkillRow";
import type { SkillWithComputed } from "../../src/pages/CharacterSheet/SkillsTab/skillsConstants";
import { openPickerCard } from "../utils/entryCard";

const baseSkill: SkillWithComputed = {
  id: "s1",
  name: "Awareness",
  characteristic: "per",
  level: "untrained",
  category: "General",
  advanced: false,
  source: "CR",
  total: 20,
};

function renderPicker(props: Partial<React.ComponentProps<typeof SkillRow>> = {}) {
  const onSelect = vi.fn();
  render(<SkillRow skill={baseSkill} editable={false} preview onSelect={onSelect} {...props} />);
  return { onSelect };
}

describe("SkillRow in a picker", () => {
  it("starts closed with the name once, the information icon and no chips", () => {
    renderPicker();

    expect(screen.getAllByText("Awareness")).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "Show information about Awareness" })
    ).toBeInTheDocument();
    expect(screen.queryByText("CR")).not.toBeInTheDocument();
    expect(screen.queryByText("Basic")).not.toBeInTheDocument();
  });

  it("shows the source, characteristic with total, type and level once the card is opened", () => {
    renderPicker();
    const card = openPickerCard(document.body, "Awareness");

    expect(within(card).getByText("CR")).toBeInTheDocument();
    expect(within(card).getByText("Per 20")).toBeInTheDocument();
    expect(within(card).getByText("Basic")).toBeInTheDocument();
    expect(within(card).getByText("Untrained")).toBeInTheDocument();
  });

  it("shows a dash for a total that is not known yet", () => {
    renderPicker({ skill: { ...baseSkill, total: null } });
    const card = openPickerCard(document.body, "Awareness");

    expect(within(card).getByText("Per —")).toBeInTheDocument();
  });

  it("shows the XP cost chip inside the opened card", () => {
    renderPicker({ cost: 150 });
    expect(screen.queryByText("150 XP")).not.toBeInTheDocument();
    const card = openPickerCard(document.body, "Awareness");

    expect(within(card).getByText("150 XP")).toBeInTheDocument();
  });

  it("selects the skill on a header tap, named after the skill, and opening does not select", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderPicker();

    await user.click(screen.getByRole("button", { name: "Expand Awareness details" }));
    expect(onSelect).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Select Awareness" }));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("has no Remove, Upgrade or Notes line", async () => {
    const user = userEvent.setup();
    renderPicker({
      editable: true,
      nextTierAccess: { status: "unlocked", level: "trained", cost: 100 } as never,
    });
    await user.click(screen.getByRole("button", { name: "Expand Awareness details" }));

    expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Upgrade/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Notes")).not.toBeInTheDocument();
  });

  it("shows only the part of the name after the category when given a display name, and keeps the full name for selecting", () => {
    renderPicker({
      skill: { ...baseSkill, id: "s2", name: "Trade (Cook)", category: "Trade", advanced: true },
      displayName: "Cook",
    });

    expect(screen.getByText("Cook")).toBeInTheDocument();
    expect(screen.queryByText("Trade (Cook)")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Select Trade (Cook)" })).toBeInTheDocument();
  });

  it("shows Gained from and Talent effects as labelled lines in the standard colours", () => {
    const skill = {
      ...baseSkill,
      level: "trained",
      baseLevel: "trained",
      eliteAdvancePurchases: {
        trained: { source: "elite-package", cost: 100, sourceName: "Encarta Maleficarum" },
      },
      talentSources: [{ name: "Talented (Awareness)", type: "Talent", amount: 10 }],
    } as unknown as SkillWithComputed;
    renderPicker({ skill });
    openPickerCard(document.body, "Awareness");

    expect(screen.getByText("Gained from")).toBeInTheDocument();
    expect(screen.getByText("Encarta Maleficarum (Elite Advance)")).toHaveClass("text-slate-300");
    expect(screen.getByText("Talent effects")).toBeInTheDocument();
    expect(screen.getByText("Talented (Awareness) (Talent): +10")).not.toHaveClass(
      "text-amber-300"
    );
  });

  it("offers no way to select when there is no select handler, but the card still opens", () => {
    renderPicker({ onSelect: undefined });

    expect(screen.queryByRole("button", { name: "Select Awareness" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Expand Awareness details" })).toBeInTheDocument();
  });
});

describe("SkillRow on the sheet", () => {
  it("shows the source chip on the skill card", () => {
    render(
      <SkillRow skill={{ ...baseSkill, level: "trained" }} editable={false} updateLevel={vi.fn()} />
    );
    const card = openPickerCard(document.body, "Awareness");

    expect(within(card).getByText("CR")).toBeInTheDocument();
  });
});
