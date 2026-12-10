// src/pages/CharacterSheet/CharacteristicsTab.tsx

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { AlternateRankSelection, CharField } from "../../types/Character";
import type {
  Characteristics,
  CorruptionBlock,
  TalentsAndTraitsBlock,
} from "../../types/Character";
import {
  getCharacteristicModifierBreakdown,
  type CharacteristicTotals,
  type CharacteristicModifierSource,
} from "../../mechanics/corruption/characteristicModifierTotals";
import { CharacteristicField } from "../../components/CharacteristicField";
import type { PatchOptions } from "../../hooks/useOptimisticOverlay";
import { isTouchOnSwipeSurface } from "../../hooks/useSwipeableTabs";
import { InfoModal } from "../../components/InfoModal";
import {
  CHARACTERISTIC_BONUS_DIVISOR,
  MOVEMENT_HALF_MULTIPLIER,
  MOVEMENT_FULL_MULTIPLIER,
  MOVEMENT_CHARGE_MULTIPLIER,
  MOVEMENT_RUN_MULTIPLIER,
} from "../../constants/gameRules";
import { calculateCharacteristicTotal } from "../../utils/stats";
import {
  CHARACTERISTIC_ADVANCE_TIERS,
  getCharacteristicTierCosts,
  makeCurrentRankPurchase,
} from "shared-rules";
import {
  uiDividerSection,
  uiInlineRow,
  uiStatGrid,
  uiSectionColumns,
  uiCardHeaderPadding,
  uiSectionHeaderText,
  uiStackCardParts,
  uiCellLabel,
  uiCellValueSm,
  uiInfoModalWrapper,
  uiInactivePreview,
  uiTextDescription,
  uiStackList,
  uiStackField,
  uiStackPage,
  uiLinedCell,
  uiUnderLabel,
  uiStackSection,
} from "../../ui/styles/editableStyles";
import {
  colourSuccessPlain,
  colourTextPrimary,
  colourErrorText,
  colourFillModalRow,
  colourFillRow,
  colourGlowCardRed,
} from "../../ui/styles/colourTokens";
import { SectionHeader } from "../../ui/SectionHeader";
import {
  getTraitMovementEffects,
  getWaryInitiativeBonus,
} from "../../mechanics/traits/traitEffects";
import { recordComponentRender } from "../../performance/performanceMetrics";
import {
  DESKTOP_LAYOUT_QUERY,
  MOUSE_POINTER_QUERY,
  useMediaQuery,
} from "../../hooks/useMediaQuery";
import { IconButton } from "../../ui/buttons/IconButton";
import { ChevronUpIcon } from "../../ui/icons/ChevronUpIcon";
import { uiIconButtonIconSize } from "../../ui/styles/buttonStyles";
import { uiCorner } from "../../ui/styles/shapeStyles";
import { uiTextSizeHeading, uiTextSizeSmall } from "../../ui/styles/textSizeStyles";
import { uiWeightStrong } from "../../ui/styles/typographyStyles";
import { uiCompactCellPadding, uiInsetY } from "../../ui/styles/paddingStyles";
import { uiSpaceAbove, uiSpaceBeside } from "../../ui/styles/marginStyles";
import { uiGapPair } from "../../ui/styles/gapStyles";

// ─── StatBlock ────────────────────────────────────────────────────────────────
// Extracted to module level to avoid re-creating the component on every render.

interface StatBlockProps {
  label: string;
  statKey: keyof Characteristics;
  editable: boolean;
  adjustment: number;
  sources: CharacteristicModifierSource[];
  tierCosts: (number | null | undefined)[];
  getCharField: (statKey: keyof Characteristics) => CharField;
  updateCharacteristic: (
    statKey: keyof Characteristics,
    value: CharField,
    options?: PatchOptions
  ) => void | Promise<boolean | void>;
}

function StatBlock({
  label,
  statKey,
  editable,
  adjustment,
  sources,
  tierCosts,
  getCharField,
  updateCharacteristic,
}: StatBlockProps) {
  recordComponentRender("StatBlock");
  const value = getCharField(statKey);
  const statTotal = calculateCharacteristicTotal(value.base, value.advances);
  const effectiveTotal = Math.max(1, statTotal + adjustment);

  const handleChange = useCallback(
    (v: CharField, options?: PatchOptions) => updateCharacteristic(statKey, v, options),
    [statKey, updateCharacteristic]
  );

  return (
    <div
      className={`${uiCorner} ${colourFillRow} ${colourFillModalRow} ${uiCardHeaderPadding} ${uiStackCardParts}`}
    >
      {/* Header: the name in the middle with the total under it */}
      <div className="flex flex-col items-center">
        <span className={`flex items-center justify-center ${uiGapPair}`}>
          <span className={uiSectionHeaderText}>{label}</span>
          {adjustment !== 0 && (
            <span className={uiInfoModalWrapper}>
              <InfoModal
                title={`${label} Adjustments`}
                content={
                  <ul className={`${uiStackField} ${uiTextDescription}`}>
                    {sources.map((source, i) => (
                      <li key={i}>
                        {source.name} ({source.type}): {source.amount > 0 ? "+" : ""}
                        {source.amount}
                      </li>
                    ))}
                  </ul>
                }
              />
            </span>
          )}
        </span>
        <span className={`${uiTextSizeHeading} ${uiWeightStrong} ${colourTextPrimary}`}>
          {effectiveTotal}
          {adjustment !== 0 && (
            <span
              className={`${uiSpaceBeside} ${uiTextSizeSmall} ${adjustment > 0 ? colourSuccessPlain : colourErrorText}`}
            >
              ({adjustment > 0 ? "+" : ""}
              {adjustment})
            </span>
          )}
        </span>
      </div>

      {/* Base / Advances */}
      <CharacteristicField
        label={label}
        hideLabel
        value={value}
        editable={editable}
        onChange={handleChange}
        tierCosts={tierCosts}
      />
    </div>
  );
}

// ─── CharacteristicsTab ───────────────────────────────────────────────────────

const STAT_KEYS = [
  "ws",
  "bs",
  "s",
  "t",
  "ag",
  "int",
  "per",
  "wp",
  "fel",
] as const satisfies readonly (keyof Characteristics)[];

const STAT_LABELS: Record<keyof Characteristics, string> = {
  ws: "Weapon Skill (WS)",
  bs: "Ballistic Skill (BS)",
  s: "Strength (S)",
  t: "Toughness (T)",
  ag: "Agility (Ag)",
  int: "Intelligence (Int)",
  per: "Perception (Per)",
  wp: "Willpower (WP)",
  fel: "Fellowship (Fel)",
};

const PEEK_PX = 32;
// Wider with a mouse, so the arrows stand clear of the current card.
const MOUSE_PEEK_PX = 56;
const GAP_PX = 12;
const COMMIT_FRACTION = 0.25;
const SETTLE_DURATION_MS = 220;

interface CharacteristicsTabProps {
  getCharField: (statKey: keyof Characteristics) => CharField;
  getEffectiveCharTotal: (statKey: keyof Characteristics) => number;
  getCharBonus: (statKey: keyof Characteristics) => number;
  editable: boolean;
  modifierTotals?: CharacteristicTotals;
  modifierSources?: Partial<Record<keyof Characteristics, CharacteristicModifierSource[]>>;
  corruption?: CorruptionBlock;
  talents?: TalentsAndTraitsBlock;
  career?: string;
  rank?: string;
  alternateRanks?: readonly AlternateRankSelection[];
  updateCharacteristic: (
    statKey: keyof Characteristics,
    value: CharField,
    options?: PatchOptions
  ) => void | Promise<boolean | void>;
}

export function CharacteristicsTab({
  getCharField,
  getEffectiveCharTotal,
  getCharBonus,
  editable,
  modifierTotals: providedModifierTotals,
  modifierSources: providedModifierSources,
  corruption,
  talents,
  career,
  rank,
  alternateRanks = [],
  updateCharacteristic,
}: CharacteristicsTabProps) {
  recordComponentRender("CharacteristicsTab");
  const isDesktopLayout = useMediaQuery(DESKTOP_LAYOUT_QUERY);
  const hasMouse = useMediaQuery(MOUSE_POINTER_QUERY);
  const fallbackBreakdown = useMemo(
    () =>
      corruption
        ? getCharacteristicModifierBreakdown(corruption, talents, career)
        : { totals: {}, sources: {} },
    [corruption, talents, career]
  );
  const modifierTotals = providedModifierTotals ?? fallbackBreakdown.totals;
  const modifierSources = providedModifierSources ?? fallbackBreakdown.sources;
  const [activeStat, setActiveStat] = useState<keyof Characteristics>("ws");
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const touchRef = useRef<{ startX: number; startY: number; isHorizontal: boolean | null } | null>(
    null
  );
  const dragOffsetRef = useRef(0);
  const animationRef = useRef<number | null>(null);
  const pendingCompleteRef = useRef<(() => void) | null>(null);

  const activeIndex = STAT_KEYS.indexOf(activeStat);
  const prevStat = STAT_KEYS[(activeIndex - 1 + STAT_KEYS.length) % STAT_KEYS.length];
  const nextStat = STAT_KEYS[(activeIndex + 1) % STAT_KEYS.length];

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setContainerWidth(width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const peekPx = hasMouse ? MOUSE_PEEK_PX : PEEK_PX;
  const slideWidth = Math.max(0, containerWidth - 2 * peekPx);
  const restingOffset = peekPx - slideWidth - GAP_PX;

  const applyTransform = useCallback(
    (offset: number) => {
      dragOffsetRef.current = offset;
      const track = trackRef.current;
      if (track) track.style.transform = `translateX(${restingOffset + offset}px)`;
    },
    [restingOffset]
  );

  useLayoutEffect(() => {
    applyTransform(0);
  }, [activeStat, applyTransform]);

  const cancelSettleAnimation = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    pendingCompleteRef.current = null;
  }, []);

  const finishPendingCommit = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    const complete = pendingCompleteRef.current;
    pendingCompleteRef.current = null;
    complete?.();
  }, []);

  const animateTo = useCallback(
    (target: number, onComplete?: () => void) => {
      finishPendingCommit();
      const start = dragOffsetRef.current;
      const distance = target - start;
      if (distance === 0) {
        onComplete?.();
        return;
      }
      pendingCompleteRef.current = onComplete ?? null;
      const startTime = performance.now();
      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / SETTLE_DURATION_MS);
        const eased = 1 - Math.pow(1 - t, 3);
        applyTransform(start + distance * eased);
        if (t < 1) {
          animationRef.current = requestAnimationFrame(step);
        } else {
          animationRef.current = null;
          const complete = pendingCompleteRef.current;
          pendingCompleteRef.current = null;
          complete?.();
        }
      };
      animationRef.current = requestAnimationFrame(step);
    },
    [applyTransform, finishPendingCommit]
  );

  useEffect(() => {
    const element = containerRef.current;
    if (!element || slideWidth === 0) return;

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      if (!isTouchOnSwipeSurface(element, event.target)) return;
      const rect = element.getBoundingClientRect();
      if (touch.clientY < rect.top) return;
      finishPendingCommit();
      touchRef.current = { startX: touch.clientX, startY: touch.clientY, isHorizontal: null };
    };

    const onTouchMove = (event: TouchEvent) => {
      const state = touchRef.current;
      if (!state) return;
      const touch = event.touches[0];
      if (!touch) return;
      const deltaX = touch.clientX - state.startX;
      const deltaY = touch.clientY - state.startY;
      if (state.isHorizontal === null) {
        if (Math.abs(deltaX) < 6 && Math.abs(deltaY) < 6) return;
        state.isHorizontal = Math.abs(deltaX) > Math.abs(deltaY);
      }
      if (state.isHorizontal) {
        event.preventDefault();
        applyTransform(deltaX);
      }
    };

    const onTouchEnd = () => {
      const state = touchRef.current;
      touchRef.current = null;
      if (!state?.isHorizontal) {
        animateTo(0);
        return;
      }
      const current = dragOffsetRef.current;
      if (Math.abs(current) > slideWidth * COMMIT_FRACTION) {
        const direction = current < 0 ? 1 : -1;
        animateTo(Math.sign(current) * (slideWidth + GAP_PX), () => {
          setActiveStat((currentStat) => {
            const currentIndex = STAT_KEYS.indexOf(currentStat);
            return STAT_KEYS[(currentIndex + direction + STAT_KEYS.length) % STAT_KEYS.length];
          });
        });
      } else {
        animateTo(0);
      }
    };

    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    document.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("touchend", onTouchEnd);
    };
  }, [slideWidth, applyTransform, animateTo, finishPendingCommit]);

  useEffect(() => cancelSettleAnimation, [cancelSettleAnimation]);

  // The mouse arrows slide one card along, the same way a swipe does.
  const slideBy = (direction: 1 | -1) => {
    animateTo(-direction * (slideWidth + GAP_PX), () => {
      setActiveStat((currentStat) => {
        const currentIndex = STAT_KEYS.indexOf(currentStat);
        return STAT_KEYS[(currentIndex + direction + STAT_KEYS.length) % STAT_KEYS.length];
      });
    });
  };

  const SB = getCharBonus("s");
  const TB = getCharBonus("t");
  const AB = getCharBonus("ag");
  const IB = getCharBonus("int");
  const PB = getCharBonus("per");
  const WPB = getCharBonus("wp");
  const FB = getCharBonus("fel");
  const baseMovementAB = Math.floor(getEffectiveCharTotal("ag") / CHARACTERISTIC_BONUS_DIVISOR);
  const movementEffects = talents
    ? getTraitMovementEffects(talents, baseMovementAB, career)
    : { agilityBonus: baseMovementAB, sources: [], modes: [] };
  const movementAB = movementEffects.agilityBonus;
  const waryInitiative = talents ? getWaryInitiativeBonus(talents, career) : 0;

  const updateCharacteristicWithPurchase = useCallback(
    (statKey: keyof Characteristics, next: CharField, options?: PatchOptions) => {
      const current = getCharField(statKey);
      const purchases = { ...current.advancePurchases };
      const tierCosts = getCharacteristicTierCosts(career, statKey, alternateRanks);

      if (next.advances > current.advances) {
        for (let index = current.advances; index < next.advances; index += 1) {
          const tier = CHARACTERISTIC_ADVANCE_TIERS[index];
          const cost = tierCosts[index];
          if (tier && typeof cost === "number") {
            purchases[tier] = makeCurrentRankPurchase(career, rank, cost);
          }
        }
      } else if (next.advances < current.advances) {
        for (let index = next.advances; index < CHARACTERISTIC_ADVANCE_TIERS.length; index += 1) {
          delete purchases[CHARACTERISTIC_ADVANCE_TIERS[index]];
        }
      }

      return updateCharacteristic(
        statKey,
        Object.keys(purchases).length > 0 ? { ...next, advancePurchases: purchases } : next,
        options
      );
    },
    [alternateRanks, career, getCharField, rank, updateCharacteristic]
  );

  return (
    <div className={`${uiStackPage} ${colourTextPrimary}`}>
      {/* Stats */}
      <div className={uiStackSection}>
        <SectionHeader>Stats</SectionHeader>
        <div className={`${uiStatGrid} grid-cols-9`}>
          {(
            [
              { label: "WS", key: "ws" },
              { label: "BS", key: "bs" },
              { label: "S", key: "s" },
              { label: "T", key: "t" },
              { label: "Ag", key: "ag" },
              { label: "Int", key: "int" },
              { label: "Per", key: "per" },
              { label: "WP", key: "wp" },
              { label: "Fel", key: "fel" },
            ] as { label: string; key: keyof Characteristics }[]
          ).map(({ label, key }) => (
            <div key={key} className={`${uiLinedCell} text-center ${uiCompactCellPadding}`}>
              <div className={uiCellLabel}>{label}</div>
              <div className={uiCellValueSm}>{getEffectiveCharTotal(key)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Characteristic Bonuses */}
      <div className={uiStackSection}>
        <div className={uiInlineRow}>
          <SectionHeader>Characteristic Bonuses</SectionHeader>
          <span className={uiInfoModalWrapper}>
            <InfoModal
              title="Characteristic Bonuses"
              content={
                <div>
                  Each Bonus = its Characteristic ÷ {CHARACTERISTIC_BONUS_DIVISOR}, rounded down.
                </div>
              }
            />
          </span>
        </div>
        <div className={`${uiStatGrid} grid-cols-7`}>
          {[
            { label: "SB", value: SB },
            { label: "TB", value: TB },
            { label: "AB", value: AB },
            { label: "IB", value: IB },
            { label: "PB", value: PB },
            { label: "WPB", value: WPB },
            { label: "FB", value: FB },
          ].map(({ label, value }) => (
            <div key={label} className={`${uiLinedCell} text-center ${uiCompactCellPadding}`}>
              <div className={uiCellLabel}>{label}</div>
              <div className={uiCellValueSm}>{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Movement */}
      <div className={uiStackSection}>
        <div className={uiInlineRow}>
          <SectionHeader>Movement</SectionHeader>
          <span className={uiInfoModalWrapper}>
            <InfoModal
              title="Movement"
              content={
                <>
                  <p className={uiTextDescription}>
                    During a Round, characters may move at one of four speeds: Half Move, Full Move,
                    Charge, or Run. The number of metres a character may move in his Turn is
                    determined by his Agility Bonus. Traits can modify some or all movement speeds.
                  </p>
                  <div className={`${uiSpaceAbove} ${uiStackField}`}>
                    <div>AB = Agility ÷ {CHARACTERISTIC_BONUS_DIVISOR}</div>
                    <div>Half: AB × {MOVEMENT_HALF_MULTIPLIER}</div>
                    <div>Full: AB × {MOVEMENT_FULL_MULTIPLIER}</div>
                    <div>Charge: AB × {MOVEMENT_CHARGE_MULTIPLIER}</div>
                    <div>Run: AB × {MOVEMENT_RUN_MULTIPLIER}</div>
                  </div>
                  {movementEffects.sources.length > 0 && (
                    <div className={`${uiSpaceAbove} ${uiDividerSection}`}>
                      <div className={`${uiWeightStrong} ${colourTextPrimary}`}>
                        Movement effects
                      </div>
                      <ul className={`${uiUnderLabel} ${uiStackField}`}>
                        {movementEffects.sources.map((source, i) => (
                          <li key={i}>{source}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {waryInitiative > 0 && <div>Initiative: +{waryInitiative} from Wary.</div>}
                </>
              }
            />
          </span>
        </div>
        <div className={`${uiStatGrid} grid-cols-4`}>
          {[
            { label: "Half", value: movementAB },
            { label: "Full", value: movementAB * MOVEMENT_FULL_MULTIPLIER },
            { label: "Charge", value: movementAB * MOVEMENT_CHARGE_MULTIPLIER },
            { label: "Run", value: movementAB * MOVEMENT_RUN_MULTIPLIER },
          ].map(({ label, value }) => (
            <div key={label} className={`${uiLinedCell} text-center ${uiCompactCellPadding}`}>
              <div className={uiCellLabel}>{label}</div>
              <div className={uiCellValueSm}>{value}</div>
            </div>
          ))}
        </div>
        {movementEffects.modes.length > 0 && (
          <div className={uiStackList}>
            <div className={`${uiStatGrid} grid-cols-1 sm:grid-cols-3`}>
              {movementEffects.modes.map((mode) => (
                <div
                  key={`${mode.name}:${mode.source}`}
                  className={`${uiLinedCell} text-center ${uiCompactCellPadding}`}
                >
                  <div className={uiCellLabel}>{mode.name}</div>
                  <div className={uiCellValueSm}>{mode.speed}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main stats: mount only the active responsive layout. */}
      {!isDesktopLayout ? (
        <div ref={containerRef} className={`relative overflow-x-hidden ${uiInsetY}`}>
          <div
            ref={trackRef}
            className="flex"
            style={{ transform: `translateX(${restingOffset}px)` }}
          >
            <div
              aria-hidden="true"
              className={uiInactivePreview}
              style={{ flex: `0 0 ${slideWidth}px`, minWidth: 0, marginRight: GAP_PX }}
            >
              <StatBlock
                key={prevStat}
                label={STAT_LABELS[prevStat]}
                statKey={prevStat}
                editable={false}
                adjustment={modifierTotals[prevStat] ?? 0}
                sources={modifierSources[prevStat] ?? []}
                tierCosts={getCharacteristicTierCosts(career, prevStat, alternateRanks)}
                getCharField={getCharField}
                updateCharacteristic={updateCharacteristicWithPurchase}
              />
            </div>
            <div
              className={`${uiCorner} ${colourGlowCardRed}`}
              style={{ flex: `0 0 ${slideWidth}px`, minWidth: 0, marginRight: GAP_PX }}
            >
              <StatBlock
                key={activeStat}
                label={STAT_LABELS[activeStat]}
                statKey={activeStat}
                editable={editable}
                adjustment={modifierTotals[activeStat] ?? 0}
                sources={modifierSources[activeStat] ?? []}
                tierCosts={getCharacteristicTierCosts(career, activeStat, alternateRanks)}
                getCharField={getCharField}
                updateCharacteristic={updateCharacteristicWithPurchase}
              />
            </div>
            <div
              aria-hidden="true"
              className={uiInactivePreview}
              style={{ flex: `0 0 ${slideWidth}px`, minWidth: 0 }}
            >
              <StatBlock
                key={nextStat}
                label={STAT_LABELS[nextStat]}
                statKey={nextStat}
                editable={false}
                adjustment={modifierTotals[nextStat] ?? 0}
                sources={modifierSources[nextStat] ?? []}
                tierCosts={getCharacteristicTierCosts(career, nextStat, alternateRanks)}
                getCharField={getCharField}
                updateCharacteristic={updateCharacteristicWithPurchase}
              />
            </div>
          </div>
          {hasMouse && (
            <>
              <div className="absolute inset-y-0 left-0 flex items-center">
                <IconButton
                  label="Previous characteristic"
                  icon={<ChevronUpIcon className={`${uiIconButtonIconSize.md} -rotate-90`} />}
                  onClick={() => slideBy(-1)}
                />
              </div>
              <div className="absolute inset-y-0 right-0 flex items-center">
                <IconButton
                  label="Next characteristic"
                  icon={<ChevronUpIcon className={`${uiIconButtonIconSize.md} rotate-90`} />}
                  onClick={() => slideBy(1)}
                />
              </div>
            </>
          )}
        </div>
      ) : (
        <div className={`${uiSectionColumns} grid grid-cols-3`}>
          {STAT_KEYS.map((key) => (
            <StatBlock
              key={key}
              label={STAT_LABELS[key]}
              statKey={key}
              editable={editable}
              adjustment={modifierTotals[key] ?? 0}
              sources={modifierSources[key] ?? []}
              tierCosts={getCharacteristicTierCosts(career, key, alternateRanks)}
              getCharField={getCharField}
              updateCharacteristic={updateCharacteristicWithPurchase}
            />
          ))}
        </div>
      )}
    </div>
  );
}
