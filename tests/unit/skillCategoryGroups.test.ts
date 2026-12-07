import { describe, expect, it } from "vitest";

import {
  groupByCategory,
  nameWithinCategory,
} from "../../src/pages/CharacterSheet/SkillsTab/skillCategoryGroups";

type Entry = { skill: { name: string; category: string }; id: string };

const entry = (name: string, category: string): Entry => ({
  skill: { name, category },
  id: name,
});

const skillOf = (item: Entry) => item.skill;

describe("groupByCategory", () => {
  it("lists General skills on their own, one row each", () => {
    const items = [entry("Awareness", "General"), entry("Athletics", "General")];

    expect(groupByCategory(items, skillOf)).toEqual([
      { type: "skill", name: "Athletics", item: items[1] },
      { type: "skill", name: "Awareness", item: items[0] },
    ]);
  });

  it("puts the skills of one family behind a single row named after it", () => {
    const items = [
      entry("Cipher (Chapter Runes)", "Cipher"),
      entry("Cipher (Mercenary Signs)", "Cipher"),
    ];

    expect(groupByCategory(items, skillOf)).toEqual([{ type: "group", name: "Cipher", items }]);
  });

  it("keeps the skills of a family in the order they were given", () => {
    const items = [entry("Lore (Xenos)", "Lore"), entry("Lore (Archaic)", "Lore")];

    const [group] = groupByCategory(items, skillOf);

    expect(group).toEqual({ type: "group", name: "Lore", items });
  });

  it("sorts General skills and family rows together by name", () => {
    const items = [
      entry("Trade (Cook)", "Trade"),
      entry("Awareness", "General"),
      entry("Cipher (Chapter Runes)", "Cipher"),
      entry("Dodge", "General"),
    ];

    expect(groupByCategory(items, skillOf).map((row) => `${row.type}:${row.name}`)).toEqual([
      "skill:Awareness",
      "group:Cipher",
      "skill:Dodge",
      "group:Trade",
    ]);
  });

  it("returns nothing for no skills", () => {
    expect(groupByCategory([], skillOf)).toEqual([]);
  });
});

describe("nameWithinCategory", () => {
  it("drops the family name and the brackets", () => {
    expect(nameWithinCategory({ name: "Cipher (Chapter Runes)", category: "Cipher" })).toBe(
      "Chapter Runes"
    );
  });

  it("keeps the whole name when nothing follows the family name", () => {
    expect(nameWithinCategory({ name: "Cipher", category: "Cipher" })).toBe("Cipher");
  });

  it("copes with a name that has no brackets", () => {
    expect(nameWithinCategory({ name: "Trade Cook", category: "Trade" })).toBe("Cook");
  });
});
