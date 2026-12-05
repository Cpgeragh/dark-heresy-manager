import { describe, expect, it } from "vitest";
import {
  effectiveFateTotal,
  effectiveWoundsTotal,
  withVitalsWithinTotals,
} from "../../src/mechanics/talents/vitalsTotals";
import type { TalentsAndTraitsBlock } from "../../src/types/Character";

const none: TalentsAndTraitsBlock = { homeworld: "", talents: [], traits: [] };
const hardy: TalentsAndTraitsBlock = {
  ...none,
  talents: [
    { uid: "s1", talentId: "sound-constitution", name: "Sound Constitution" },
    { uid: "s2", talentId: "sound-constitution", name: "Sound Constitution" },
  ],
};
const fated: TalentsAndTraitsBlock = {
  ...none,
  talents: [
    {
      uid: "t1",
      talentId: "touched-by-the-fates",
      name: "Touched by the Fates",
      acquisition: { touchedByFatesPoints: 2 },
    },
  ],
};

const wounds = { total: 10, current: 12, criticalDamage: 0, fatigue: 0 };
const fate = { total: 4, current: 4 };

describe("effective totals", () => {
  it("adds the talent bonus to a Wounds total", () => {
    expect(effectiveWoundsTotal(10, hardy)).toBe(12);
    expect(effectiveWoundsTotal(10)).toBe(10);
    expect(effectiveWoundsTotal(0, none)).toBe(1);
  });

  it("takes a Fate Point total a talent sets in place of the typed one", () => {
    expect(effectiveFateTotal(4, fated)).toBe(2);
    expect(effectiveFateTotal(4, none)).toBe(4);
    expect(effectiveFateTotal(-1)).toBe(0);
  });
});

describe("withVitalsWithinTotals", () => {
  it("lowers current Wounds in the same save as removing a talent that gave them", () => {
    const character = { wounds, fate, talentsAndTraits: hardy };

    expect(withVitalsWithinTotals(character, { talentsAndTraits: none })).toEqual({
      talentsAndTraits: none,
      wounds: { ...wounds, current: 10 },
    });
  });

  it("lowers current Fate Points when a new talent sets a smaller total", () => {
    const character = { wounds: { ...wounds, current: 5 }, fate, talentsAndTraits: none };

    expect(withVitalsWithinTotals(character, { talentsAndTraits: fated })).toEqual({
      talentsAndTraits: fated,
      fate: { total: 4, current: 2 },
    });
  });

  it("leaves a current value that is still within the new total", () => {
    const character = { wounds: { ...wounds, current: 3 }, fate, talentsAndTraits: hardy };
    const partial = { talentsAndTraits: none };

    expect(withVitalsWithinTotals(character, partial)).toEqual(partial);
  });

  it("leaves current values alone when the change does not lower a total", () => {
    const character = { wounds: { ...wounds, current: 40 }, fate, talentsAndTraits: none };
    const partial = { talentsAndTraits: { ...none, homeworldNotes: "note" } };

    expect(withVitalsWithinTotals(character, partial)).toEqual(partial);
  });

  it("leaves a save without talents as it is", () => {
    const character = { wounds, fate, talentsAndTraits: hardy };
    const partial = { gear: [] };

    expect(withVitalsWithinTotals(character, partial)).toBe(partial);
  });
});
