// src/mechanics/talents/vitalsTotals.ts
// The Wounds and Fate Point totals that count, and keeping the current values within them.

import type {
  Character,
  FateBlock,
  TalentsAndTraitsBlock,
  WoundsBlock,
} from "../../types/Character";
import { getTalentFateEffects, getTalentWoundModifierSources } from "./talentEffects";

const sum = (sources: readonly { amount: number }[]) =>
  sources.reduce((total, source) => total + source.amount, 0);

export function effectiveWoundsTotal(total: number, talents?: TalentsAndTraitsBlock): number {
  return Math.max(1, total + sum(talents ? getTalentWoundModifierSources(talents) : []));
}

export function effectiveFateTotal(total: number, talents?: TalentsAndTraitsBlock): number {
  if (!talents) return Math.max(0, total);
  const effects = getTalentFateEffects(talents);
  return Math.max(0, (effects.overrideTotal ?? total) + sum(effects.modifierSources));
}

/**
 * When a talent or trait change lowers a total below its current value, adds the lowered current
 * value to the same save. A current value that the change does not affect is left alone.
 */
export function withVitalsWithinTotals(
  character: Pick<Character, "wounds" | "fate" | "talentsAndTraits">,
  partial: Record<string, unknown>
): Record<string, unknown> {
  const talents = partial.talentsAndTraits as TalentsAndTraitsBlock | undefined;
  if (!talents) return partial;

  const result = { ...partial };
  const wounds = (partial.wounds as WoundsBlock | undefined) ?? character.wounds;
  const woundsLimit = effectiveWoundsTotal(wounds.total, talents);
  if (
    woundsLimit < effectiveWoundsTotal(character.wounds.total, character.talentsAndTraits) &&
    wounds.current > woundsLimit
  ) {
    result.wounds = { ...wounds, current: woundsLimit };
  }

  const fate = (partial.fate as FateBlock | undefined) ?? character.fate;
  const fateLimit = effectiveFateTotal(fate.total, talents);
  if (
    fateLimit < effectiveFateTotal(character.fate.total, character.talentsAndTraits) &&
    fate.current > fateLimit
  ) {
    result.fate = { ...fate, current: fateLimit };
  }

  return result;
}
