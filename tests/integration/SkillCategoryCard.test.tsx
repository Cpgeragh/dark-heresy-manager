import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { SkillCategoryCard } from "../../src/pages/CharacterSheet/SkillsTab/SkillCategoryCard";
import type { SkillWithComputed } from "../../src/pages/CharacterSheet/SkillsTab/skillsConstants";

const skill = (overrides: Partial<SkillWithComputed>): SkillWithComputed => ({
  id: "s1",
  name: "Cipher (Chapter Runes)",
  characteristic: "int",
  level: "untrained",
  category: "Cipher",
  advanced: false,
  source: "CR",
  total: 20,
  ...overrides,
});

describe("SkillCategoryCard", () => {
  it("is named after the family and opens its list when chosen", async () => {
    const onOpen = vi.fn();
    render(<SkillCategoryCard category="Cipher" skills={[skill({})]} onOpen={onOpen} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Cipher" }));

    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("shows each source once, however many skills share it", () => {
    render(
      <SkillCategoryCard
        category="Cipher"
        skills={[
          skill({ id: "a", source: "CR" }),
          skill({ id: "b", name: "Cipher (Mercenary Signs)", source: "CR" }),
          skill({ id: "c", name: "Cipher (Thieves' Cant)", source: "IH" }),
        ]}
        onOpen={() => {}}
      />
    );

    expect(screen.getAllByText("CR")).toHaveLength(1);
    expect(screen.getAllByText("IH")).toHaveLength(1);
  });

  it("shows each characteristic of the family once", () => {
    render(
      <SkillCategoryCard
        category="Lore"
        skills={[
          skill({ id: "a", characteristic: "int" }),
          skill({ id: "b", characteristic: "int" }),
          skill({ id: "c", characteristic: "per" }),
        ]}
        onOpen={() => {}}
      />
    );

    expect(screen.getAllByText("Int")).toHaveLength(1);
    expect(screen.getAllByText("Per")).toHaveLength(1);
  });

  it("shows the Advanced chip for an advanced family and not for a basic one", () => {
    const { unmount } = render(
      <SkillCategoryCard category="Cipher" skills={[skill({ advanced: true })]} onOpen={() => {}} />
    );
    expect(screen.getByText("Advanced")).toBeInTheDocument();
    unmount();

    render(
      <SkillCategoryCard
        category="Cipher"
        skills={[skill({ advanced: false })]}
        onOpen={() => {}}
      />
    );
    expect(screen.queryByText("Advanced")).not.toBeInTheDocument();
  });

  it("shows no source chip for skills with no source", () => {
    render(
      <SkillCategoryCard
        category="Cipher"
        skills={[skill({ source: undefined })]}
        onOpen={() => {}}
      />
    );

    expect(screen.queryByText("CR")).not.toBeInTheDocument();
  });
});
