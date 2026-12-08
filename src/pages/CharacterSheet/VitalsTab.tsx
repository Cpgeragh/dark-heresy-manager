// src/pages/CharacterSheet/VitalsTab.tsx

import { useCallback, useRef, useState } from "react";
import { Stepper } from "../../components/Stepper";
import { InfoModal } from "../../components/InfoModal";
import { COUNTER_PATCH_OPTIONS, type PatchOptions } from "../../hooks/useOptimisticOverlay";
import type {
  Character,
  WoundsBlock,
  FateBlock,
  TalentsAndTraitsBlock,
} from "../../types/Character";
import {
  getTalentFateEffects,
  getTalentWoundModifierSources,
} from "../../mechanics/talents/talentEffects";
import { effectiveFateTotal, effectiveWoundsTotal } from "../../mechanics/talents/vitalsTotals";
import {
  editableTotalClass,
  uiSection,
  uiFourSplitCells,
  uiTwoSplitCells,
  uiCellValue,
  uiInfoModalWrapper,
  uiTextDescription,
  uiStackPage,
  uiStackField,
  uiStackBody,
  uiUnderLabel,
  uiAfterHeadingGap,
} from "../../ui/styles/editableStyles";
import {
  colourSuccessPlain,
  colourTextPrimary,
  colourErrorText,
} from "../../ui/styles/colourTokens";
import { SectionHeader } from "../../ui/SectionHeader";
import { WOUNDS_CRITICAL_THRESHOLD, FATE_CRITICAL_THRESHOLD } from "../../constants/gameRules";
import { recordComponentRender } from "../../performance/performanceMetrics";
import { uiTextSizeSmall, uiTextSizeVitalsLabel } from "../../ui/styles/textSizeStyles";
import { uiWeightStrong } from "../../ui/styles/typographyStyles";
import { uiSpaceBelow, uiSpaceBeside } from "../../ui/styles/marginStyles";
import { uiGapPair } from "../../ui/styles/gapStyles";

const VITALS_RULE_TEXT = {
  criticalDamage:
    "Any Damage taken in excess of a character's Wounds counts as Critical Damage. When this occurs, immediately consult the table that corresponds with the location (arm, body, etc.) and the type of attack (Energy, Explosive, Impact or Rending). The Critical Damage total determines the severity of the injury to the location. Should the character survive, the Critical Damage still remains. If the same character takes Damage again, the Critical Damage is added to the existing Damage and the cumulative Damage total is used to determine the new Critical Effect.",
  fatigue:
    "Not all Damage is lethal in Dark Heresy. Exhaustion, combat trauma or swapping licks with bare fists can all leave a character battered, but more or less intact. Fatigue measures the amount of non-lethal Damage a character can take over the course of game play. Characters gain Fatigue from certain types of attacks, Grappling, forced marching and other Actions which push them beyond safe limits. A character can take a number of levels of Fatigue equal to his Toughness Bonus, so a character with a four Toughness Bonus can take four levels of Fatigue. Should a character take a number of levels of Fatigue in excess of his Toughness Bonus, he collapses, unconscious for 10-TB minutes. Characters suffering from Fatigue are at a -10 penalty to all Tests.",
};

interface VitalsTabProps {
  character: Character;
  editable: boolean;
  toughnessBonus: number;
  onUpdateWounds: (next: WoundsBlock, options?: PatchOptions) => unknown;
  onUpdateFate: (next: FateBlock, options?: PatchOptions) => unknown;
  talents?: TalentsAndTraitsBlock;
}

const totalInputClass = editableTotalClass();

export function VitalsTab({
  character,
  editable,
  toughnessBonus,
  onUpdateWounds,
  onUpdateFate,
  talents,
}: VitalsTabProps) {
  recordComponentRender("VitalsTab");
  const { wounds, fate } = character;
  const woundSources = talents ? getTalentWoundModifierSources(talents) : [];
  const woundAdjustment = woundSources.reduce((total, source) => total + source.amount, 0);
  const woundsLimit = effectiveWoundsTotal(wounds.total, talents);
  const fateEffects = talents ? getTalentFateEffects(talents) : { modifierSources: [] };
  const fateLimit = effectiveFateTotal(fate.total, talents);

  const [woundsTotalDraft, setWoundsTotalDraft] = useState<string | null>(null);
  const [fateTotalDraft, setFateTotalDraft] = useState<string | null>(null);
  // The total typed since the box was entered, and its save, kept until the box is left.
  const typedWounds = useRef<{ total: number; saved: unknown } | null>(null);
  const typedFate = useRef<{ total: number; saved: unknown } | null>(null);

  const handleCurrentWoundsChange = useCallback(
    (v: number) => onUpdateWounds({ ...wounds, current: v }, COUNTER_PATCH_OPTIONS),
    [wounds, onUpdateWounds]
  );
  const handleCriticalDamageChange = useCallback(
    (v: number) => onUpdateWounds({ ...wounds, criticalDamage: v }, COUNTER_PATCH_OPTIONS),
    [wounds, onUpdateWounds]
  );
  const handleFatigueChange = useCallback(
    (v: number) => onUpdateWounds({ ...wounds, fatigue: v }, COUNTER_PATCH_OPTIONS),
    [wounds, onUpdateWounds]
  );
  const handleWoundsTotalChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      if (raw === "") {
        setWoundsTotalDraft(raw);
        return;
      }
      const n = parseInt(raw, 10);
      if (!isNaN(n) && n >= 1) {
        setWoundsTotalDraft(null);
        typedWounds.current = { total: n, saved: onUpdateWounds({ ...wounds, total: n }) };
      }
    },
    [wounds, onUpdateWounds]
  );

  const handleCurrentFateChange = useCallback(
    (v: number) => onUpdateFate({ ...fate, current: v }, COUNTER_PATCH_OPTIONS),
    [fate, onUpdateFate]
  );
  const handleFateTotalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "") {
      setFateTotalDraft(raw);
      return;
    }
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n >= 0) {
      setFateTotalDraft(null);
      typedFate.current = { total: n, saved: onUpdateFate({ ...fate, total: n }) };
    }
  };

  // A total is judged when its box is left, because typing "12" passes through "1". The lowering is
  // sent after the typed total has been saved, so that the older save cannot undo it.
  const leaveWoundsTotal = async () => {
    setWoundsTotalDraft(null);
    const typed = typedWounds.current;
    typedWounds.current = null;
    if (!typed) return;
    const limit = effectiveWoundsTotal(typed.total, talents);
    if (wounds.current <= limit) return;
    await typed.saved;
    onUpdateWounds({ ...wounds, total: typed.total, current: limit });
  };
  const leaveFateTotal = async () => {
    setFateTotalDraft(null);
    const typed = typedFate.current;
    typedFate.current = null;
    if (!typed) return;
    const limit = effectiveFateTotal(typed.total, talents);
    if (fate.current <= limit) return;
    await typed.saved;
    onUpdateFate({ ...fate, total: typed.total, current: limit });
  };

  function dangerClass(value: number, criticalThreshold: number): string {
    return value <= criticalThreshold ? `${colourErrorText} ${uiWeightStrong}` : "";
  }

  function dangerClassAbove(value: number, threshold: number): string {
    return value > threshold ? `${colourErrorText} ${uiWeightStrong}` : "";
  }

  return (
    <div className={`${uiStackPage} ${colourTextPrimary}`}>
      <div>
        <SectionHeader>Combat Status</SectionHeader>
        <section className={`${uiSection} ${uiAfterHeadingGap}`}>
          <div className="grid grid-cols-2 sm:grid-cols-4">
            <div className={uiFourSplitCells[0]}>
              <div
                className={`flex items-center justify-center ${uiGapPair} ${uiTextSizeVitalsLabel} ${colourTextPrimary} ${uiSpaceBelow}`}
              >
                <span>Total Wounds</span>
                {woundSources.length > 0 && (
                  <span className={uiInfoModalWrapper}>
                    <InfoModal
                      title="Total Wounds Adjustments"
                      content={
                        <ul className={`${uiStackField} ${uiTextDescription}`}>
                          {woundSources.map((source, index) => (
                            <li key={index}>
                              {source.name} (Talent): {source.amount > 0 ? "+" : ""}
                              {source.amount}
                            </li>
                          ))}
                        </ul>
                      }
                    />
                  </span>
                )}
              </div>
              <div className="flex-1 flex items-center justify-center">
                {editable ? (
                  <input
                    type="text"
                    inputMode="numeric"
                    className={totalInputClass}
                    value={
                      woundsTotalDraft ??
                      (Number.isFinite(wounds.total) && wounds.total >= 1
                        ? String(wounds.total)
                        : "")
                    }
                    onChange={handleWoundsTotalChange}
                    onBlur={() => void leaveWoundsTotal()}
                    onFocus={(e) => e.target.select()}
                    placeholder="1+"
                    aria-label="Total wounds"
                    autoComplete="off"
                  />
                ) : (
                  <div className={uiCellValue}>{woundsLimit}</div>
                )}
                {editable && woundAdjustment !== 0 && (
                  <span
                    className={`${uiSpaceBeside} ${uiTextSizeSmall} ${woundAdjustment > 0 ? colourSuccessPlain : colourErrorText}`}
                  >
                    = {woundsLimit} ({woundAdjustment > 0 ? "+" : ""}
                    {woundAdjustment})
                  </span>
                )}
              </div>
            </div>

            <div className={uiFourSplitCells[1]}>
              <div className={`${uiTextSizeVitalsLabel} ${colourTextPrimary} ${uiSpaceBelow}`}>
                Current Wounds
              </div>
              <div className="flex-1 flex items-center justify-center">
                <Stepper
                  value={wounds.current}
                  max={woundsLimit}
                  editable={editable}
                  onChange={handleCurrentWoundsChange}
                  dangerClassName={dangerClass(wounds.current, WOUNDS_CRITICAL_THRESHOLD)}
                />
              </div>
            </div>

            <div className={uiFourSplitCells[2]}>
              <div className={`flex items-center justify-center ${uiGapPair} ${uiSpaceBelow}`}>
                <span className={`${uiTextSizeVitalsLabel} ${colourTextPrimary}`}>
                  Critical Damage
                </span>
                <span className={uiInfoModalWrapper}>
                  <InfoModal
                    title="Critical Damage"
                    content={<p className={uiTextDescription}>{VITALS_RULE_TEXT.criticalDamage}</p>}
                  />
                </span>
              </div>
              <div className="flex-1 flex items-center justify-center">
                <Stepper
                  value={wounds.criticalDamage}
                  editable={editable}
                  onChange={handleCriticalDamageChange}
                />
              </div>
            </div>

            <div className={uiFourSplitCells[3]}>
              <div className={`flex items-center justify-center ${uiGapPair} ${uiSpaceBelow}`}>
                <span className={`${uiTextSizeVitalsLabel} ${colourTextPrimary}`}>Fatigue</span>
                <span className={uiInfoModalWrapper}>
                  <InfoModal
                    title="Fatigue"
                    content={<p className={uiTextDescription}>{VITALS_RULE_TEXT.fatigue}</p>}
                  />
                </span>
              </div>
              <div className="flex-1 flex items-center justify-center">
                <Stepper
                  value={wounds.fatigue}
                  editable={editable}
                  onChange={handleFatigueChange}
                  dangerClassName={dangerClassAbove(wounds.fatigue, toughnessBonus)}
                />
              </div>
              {wounds.fatigue > toughnessBonus && (
                <div
                  className={`${uiTextSizeSmall} ${colourErrorText} ${uiWeightStrong} ${uiUnderLabel}`}
                >
                  Unconscious
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <div>
        <div className={`flex items-center ${uiGapPair} ${uiSpaceBelow}`}>
          <SectionHeader>Fate Points</SectionHeader>
          <span className={uiInfoModalWrapper}>
            <InfoModal
              title="Using Fate Points"
              content={
                <div className={uiStackBody}>
                  <p className={uiTextDescription}>
                    Fate Points allow you to turn luck to your advantage, hitting with that bolter
                    shot when you would have otherwise missed, or cracking the security code on a
                    door just in time to make a hasty escape. Using these twists of fate, you can
                    take a few more risks, which makes the game faster and far more exciting than
                    would otherwise be the case.
                  </p>
                  <p className={uiTextDescription}>
                    That said, you have a limited pool of Fate Points and whenever you spend a Fate
                    Point, you reduce your pool by one, so choose wisely. Fate Points are restored
                    at the start of the next gaming session. Spending a Fate Point allows a
                    character to do one of the following things:
                  </p>
                  <ul className={`list-disc list-inside ${uiTextDescription} ${uiStackField}`}>
                    <li>Re-roll any one failed Test. The results of the re-roll are final.</li>
                    <li>Count as having rolled a 10 for their Initiative.</li>
                    <li>Add an extra degree of success to a Test.</li>
                    <li>Instantly recover 1d5 Wounds.</li>
                    <li>Recover from being Stunned.</li>
                  </ul>
                </div>
              }
            />
          </span>
        </div>
        <section className={uiSection}>
          <div className="grid grid-cols-2">
            <div className={uiTwoSplitCells[0]}>
              <div
                className={`flex items-center justify-center ${uiGapPair} ${uiTextSizeVitalsLabel} ${colourTextPrimary} ${uiSpaceBelow}`}
              >
                <span>Total</span>
                {(fateEffects.overrideSource || fateEffects.modifierSources.length > 0) && (
                  <span className={uiInfoModalWrapper}>
                    <InfoModal
                      title="Total Fate Point Adjustments"
                      content={
                        <ul className={`${uiStackField} ${uiTextDescription}`}>
                          {fateEffects.overrideSource && (
                            <li>
                              {fateEffects.overrideSource} (Talent): set to{" "}
                              {fateEffects.overrideTotal}
                            </li>
                          )}
                          {fateEffects.modifierSources.map((source, index) => (
                            <li key={index}>
                              {source.name} (Talent): {source.amount > 0 ? "+" : ""}
                              {source.amount}
                            </li>
                          ))}
                        </ul>
                      }
                    />
                  </span>
                )}
              </div>
              <div className="flex-1 flex items-center justify-center">
                {editable ? (
                  <input
                    type="text"
                    inputMode="numeric"
                    className={totalInputClass}
                    value={fateTotalDraft ?? String(fate.total)}
                    onChange={handleFateTotalChange}
                    onBlur={() => void leaveFateTotal()}
                    onFocus={(e) => e.target.select()}
                    placeholder="0+"
                    aria-label="Total fate points"
                    autoComplete="off"
                  />
                ) : (
                  <div className={uiCellValue}>{fateLimit}</div>
                )}
                {editable && fateLimit !== fate.total && (
                  <span className={`${uiSpaceBeside} ${uiTextSizeSmall} ${colourSuccessPlain}`}>
                    = {fateLimit}
                  </span>
                )}
              </div>
            </div>

            <div className={uiTwoSplitCells[1]}>
              <div className={`${uiTextSizeVitalsLabel} ${colourTextPrimary} ${uiSpaceBelow}`}>
                Current
              </div>
              <div className="flex-1 flex items-center justify-center">
                <Stepper
                  value={fate.current}
                  max={fateLimit}
                  editable={editable}
                  onChange={handleCurrentFateChange}
                  dangerClassName={dangerClass(fate.current, FATE_CRITICAL_THRESHOLD)}
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
