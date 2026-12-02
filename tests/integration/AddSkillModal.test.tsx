// tests/integration/AddSkillModal.test.tsx
import { describe, it, expect, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { AddSkillModal } from "../../src/pages/CharacterSheet/SkillsTab/AddSkillModal";
import type { SkillWithComputed } from "../../src/pages/CharacterSheet/SkillsTab/skillsConstants";

const untrainedSkills: SkillWithComputed[] = [
  {
    id: "s1",
    name: "Awareness",
    characteristic: "per",
    level: "untrained",
    category: "General",
    advanced: false,
    source: "CR",
    total: 20,
  },
];

function setup(props: Partial<React.ComponentProps<typeof AddSkillModal>> = {}) {
  const onAdd = vi.fn();
  const onClose = vi.fn();
  const rendered = render(
    <AddSkillModal
      isOpen
      editable
      onClose={onClose}
      untrainedSkills={untrainedSkills}
      onAdd={onAdd}
      {...props}
    />
  );
  return { onAdd, onClose, ...rendered };
}

describe("AddSkillModal skill row", () => {
  it("selects the skill (calls onAdd) when the row itself is clicked", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup();
    await user.click(screen.getAllByRole("button", { name: /Awareness/ })[0]);
    expect(onAdd).toHaveBeenCalledWith("s1");
  });

  it("shows the row as waiting while the add is saving", async () => {
    const user = userEvent.setup();
    let settle: () => void = () => {};
    const onAdd = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          settle = () => resolve(true);
        })
    );
    setup({ onAdd });

    const row = screen.getAllByRole("button", { name: /Awareness/ })[0];
    await user.click(row);
    expect(row).toBeDisabled();
    expect(row).toHaveAttribute("aria-busy", "true");

    await act(async () => {
      settle();
    });
    expect(row).toBeEnabled();
    expect(row).not.toHaveAttribute("aria-busy");
  });

  it("ignores leading and trailing spaces in search", async () => {
    const user = userEvent.setup();
    setup();

    await user.type(screen.getByRole("searchbox"), " Awareness ");

    expect(screen.getAllByRole("button", { name: /Awareness/ }).length).toBeGreaterThan(0);
    expect(screen.queryByText("No skills found.")).not.toBeInTheDocument();
  });

  it("clears search when the picker closes", async () => {
    const user = userEvent.setup();
    const { onClose } = setup();
    const search = screen.getByRole("searchbox");

    await user.type(search, "Aware");
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(search).toHaveValue("");
  });

  it("shows every characteristic used by a mixed-characteristic group", () => {
    setup({
      untrainedSkills: [
        {
          ...untrainedSkills[0],
          id: "trade-agri",
          name: "Trade (Agri)",
          characteristic: "s",
          category: "Trade",
          advanced: true,
        },
        {
          ...untrainedSkills[0],
          id: "trade-cook",
          name: "Trade (Cook)",
          characteristic: "int",
          category: "Trade",
          advanced: true,
        },
      ],
    });

    const groupButton = screen
      .getByRole("button", { name: /Trade/ })
      .closest<HTMLElement>(".overflow-hidden")!;
    expect(groupButton).toHaveTextContent("S");
    expect(groupButton).toHaveTextContent("Int");
  });

  it("returns to the list when the open category no longer has skills", async () => {
    const user = userEvent.setup();
    const groupedSkills = [
      { ...untrainedSkills[0], category: "Trade", name: "Trade (Agri)", advanced: true },
      { ...untrainedSkills[0], id: "s2", category: "Trade", name: "Trade (Cook)", advanced: true },
    ];
    const { onAdd, onClose, rerender } = setup({ untrainedSkills: groupedSkills });
    await user.click(screen.getByRole("button", { name: /Trade/ }));
    expect(screen.getByRole("dialog", { name: "Trade" })).toBeInTheDocument();

    rerender(
      <AddSkillModal isOpen editable onClose={onClose} untrainedSkills={[]} onAdd={onAdd} />
    );

    expect(screen.queryByRole("dialog", { name: "Trade" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Add Skill" })).toBeInTheDocument();
  });
});

describe("AddSkillModal with a career-restricted list", () => {
  const twoSkills: SkillWithComputed[] = [
    { ...untrainedSkills[0], id: "s1", name: "Awareness" },
    { ...untrainedSkills[0], id: "s2", name: "Dodge" },
  ];

  it("only shows skills with a known unlocked cost by default", () => {
    setup({ untrainedSkills: twoSkills, unlockedCosts: new Map([["s1", 100]]) });
    expect(screen.getByRole("button", { name: "Select Awareness" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Select Dodge" })).not.toBeInTheDocument();
  });

  it("shows the known cost as a chip inside the opened card", async () => {
    const user = userEvent.setup();
    setup({ untrainedSkills: twoSkills, unlockedCosts: new Map([["s1", 100]]) });
    expect(screen.queryByText("100 XP")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Expand Awareness details" }));
    expect(screen.getAllByText("100 XP").length).toBeGreaterThan(0);
  });

  it("selecting a skill with a known cost calls onAdd with no manual cost", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup({ untrainedSkills: twoSkills, unlockedCosts: new Map([["s1", 100]]) });
    await user.click(screen.getByRole("button", { name: "Select Awareness" }));
    expect(onAdd).toHaveBeenCalledWith("s1");
  });

  it("offers no Show all button and no typed-cost step, so a skill the career does not sell is never listed", async () => {
    const user = userEvent.setup();
    const { onAdd } = setup({
      untrainedSkills: twoSkills,
      unlockedCosts: new Map([["s1", 100]]),
    });

    expect(screen.queryByRole("button", { name: /Show all/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Select Dodge" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Select Awareness" }));

    expect(onAdd).toHaveBeenCalledWith("s1");
    expect(screen.queryByRole("dialog", { name: /^Train / })).not.toBeInTheDocument();
  });

  it("lists only the unlocked skills of a category when the category is opened", async () => {
    const user = userEvent.setup();
    const tradeSkills: SkillWithComputed[] = [
      {
        ...untrainedSkills[0],
        id: "trade-agri",
        name: "Trade (Agri)",
        category: "Trade",
        advanced: true,
      },
      {
        ...untrainedSkills[0],
        id: "trade-cook",
        name: "Trade (Cook)",
        category: "Trade",
        advanced: true,
      },
    ];
    const { onAdd } = setup({
      untrainedSkills: tradeSkills,
      unlockedCosts: new Map([["trade-agri", 100]]),
    });

    await user.click(screen.getByRole("button", { name: /Trade/ }));
    expect(screen.getByRole("button", { name: "Select Trade (Agri)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Select Trade (Cook)" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Select Trade (Agri)" }));
    expect(onAdd).toHaveBeenCalledWith("trade-agri");
  });

  it("does not restrict or show cost chips when unlockedCosts isn't provided at all", () => {
    setup({ untrainedSkills: twoSkills });
    expect(screen.getByRole("button", { name: "Select Dodge" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show all skills" })).not.toBeInTheDocument();
    expect(screen.queryByText("100 XP")).not.toBeInTheDocument();
  });
});

describe("AddSkillModal in read-only View Skills mode", () => {
  it("renders skill rows with no click target, since there's nothing left to reveal", () => {
    const { onAdd } = setup({ editable: false });
    expect(screen.queryByRole("button", { name: "Select Awareness" })).not.toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });
});
