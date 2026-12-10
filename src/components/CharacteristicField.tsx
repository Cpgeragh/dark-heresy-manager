// src/components/CharacteristicField.tsx

import { useState, useCallback, useRef } from "react";
import type { CharField } from "../types/Character";
import type { PatchOptions } from "../hooks/useOptimisticOverlay";
import { MAX_CHARACTERISTIC_ADVANCES } from "../constants/gameRules";
import { validateCharacteristicBase, validateCharacteristicTotal } from "../utils/validation";
import {
  uiStatGrid,
  editableInputClass,
  uiTextError,
  uiDividerLeft,
  uiCardPartDivider,
  uiStackField,
} from "../ui/styles/editableStyles";
import {
  colourAdvanceHover,
  colourAmberPlain,
  colourAdvanceFilled,
  colourAdvanceEmpty,
} from "../ui/styles/colourTokens";
import { uiDisabledLook, uiFocusRing, uiPressFeedback } from "../ui/styles/buttonStyles";
import { recordComponentRender } from "../performance/performanceMetrics";
import { uiCornerSmall } from "../ui/styles/shapeStyles";
import { ConfirmModal } from "../ui/modals/ConfirmModal";
import { uiWidthAdvanceSquare, uiWidthBaseValue } from "../ui/styles/widthStyles";
import { uiColumnPaddingAfterLine, uiColumnPaddingBeforeLine } from "../ui/styles/paddingStyles";
import { uiTextSizeLarge, uiTextSizeSmall, uiTextSizeTiny } from "../ui/styles/textSizeStyles";
import { uiLineFit, uiWeightStrong } from "../ui/styles/typographyStyles";
import { uiFieldLabelGap, uiSpaceAbove, uiSpaceBelowTight } from "../ui/styles/marginStyles";
import { FormLabel } from "../ui/forms/FormLabel";
import { uiBorderLine } from "../ui/styles/borderStyles";

interface Props {
  label: string;
  value: CharField;
  editable: boolean;
  onChange: (newValue: CharField, options?: PatchOptions) => void | Promise<boolean | void>;
  hideLabel?: boolean;
  /** XP cost of each of the 4 advance tiers, in order. Undefined entries show no cost. */
  tierCosts?: (number | null | undefined)[];
}

export function CharacteristicField({
  label,
  value,
  editable,
  onChange,
  hideLabel = false,
  tierCosts,
}: Props) {
  recordComponentRender("CharacteristicField");
  const { base, advances } = value;
  const [error, setError] = useState<string | undefined>();
  const [draft, setDraft] = useState(String(base));
  const [pendingAdvances, setPendingAdvances] = useState<number | null>(null);
  const isFocused = useRef(false);

  // ── Base input handlers ────────────────────────────────────────────────────

  const commitBase = useCallback(
    (raw: string) => {
      const num = parseInt(raw, 10);

      if (raw.trim() === "" || isNaN(num)) {
        setDraft(String(base)); // revert to last committed value
        setError(undefined);
        return;
      }

      const baseCheck = validateCharacteristicBase(num);
      if (!baseCheck.isValid) {
        setError(baseCheck.error);
        setDraft(String(base));
        return;
      }

      const totalCheck = validateCharacteristicTotal(num, advances);
      if (!totalCheck.isValid) {
        setError(totalCheck.error);
        setDraft(String(base));
        return;
      }

      setError(undefined);
      onChange({ base: num, advances });
    },
    [advances, base, onChange]
  );

  const handleBaseFocus = useCallback(() => {
    isFocused.current = true;
    setDraft(String(base)); // sync to current committed value on focus
  }, [base]);

  const handleBaseChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    // Strip anything that isn't a digit: no minus, no decimal, no letters
    setDraft(e.target.value.replace(/\D/g, ""));
  }, []);

  const handleBaseBlur = useCallback(() => {
    isFocused.current = false;
    commitBase(draft);
  }, [commitBase, draft]);

  const handleBaseKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") commitBase(draft);
      if (e.key === "Escape") {
        setDraft(String(base));
        setError(undefined);
        (e.target as HTMLInputElement).blur();
      }
    },
    [base, commitBase, draft]
  );

  const toggleAdvance = useCallback(
    (index: number) => {
      if (!editable) return;
      if (tierCosts?.[index] === null) return;

      let newAdvances = index < advances ? index : index + 1;

      if (newAdvances < 0) newAdvances = 0;
      if (newAdvances > MAX_CHARACTERISTIC_ADVANCES) newAdvances = MAX_CHARACTERISTIC_ADVANCES;

      // Validate total won't exceed max
      const totalCheck = validateCharacteristicTotal(base, newAdvances);
      if (!totalCheck.isValid) {
        setError(totalCheck.error);
        return;
      }

      setError(undefined);
      setPendingAdvances(newAdvances);
    },
    [editable, base, advances, tierCosts]
  );

  const isUpgrade = pendingAdvances !== null && pendingAdvances > advances;
  const changedTierCosts =
    pendingAdvances === null
      ? []
      : isUpgrade
        ? (tierCosts?.slice(advances, pendingAdvances) ?? [])
        : (tierCosts?.slice(pendingAdvances, advances) ?? []);
  const hasCompleteCost =
    changedTierCosts.length === Math.abs((pendingAdvances ?? advances) - advances) &&
    changedTierCosts.every((cost): cost is number => typeof cost === "number");
  const changedXp = hasCompleteCost
    ? changedTierCosts.reduce((sum, cost) => sum + cost, 0)
    : undefined;

  const confirmAdvanceChange = useCallback(async () => {
    if (pendingAdvances === null) return;
    const next = { base, advances: pendingAdvances };
    const saved = await onChange(next);
    if (saved !== false) setPendingAdvances(null);
  }, [base, onChange, pendingAdvances]);

  return (
    <>
      <div className={uiCardPartDivider}>
        {!hideLabel && (
          <div className={`${uiWeightStrong} ${uiTextSizeLarge} ${uiSpaceBelowTight}`}>{label}</div>
        )}

        {/* Base value and advances share one row, each under its own heading */}
        <div className="grid grid-cols-5">
          <div className={`flex min-w-0 flex-col items-center ${uiColumnPaddingBeforeLine}`}>
            <FormLabel htmlFor={`${label}-base`} className={uiFieldLabelGap}>
              Base
            </FormLabel>
            <input
              id={`${label}-base`}
              type="text"
              inputMode="numeric"
              value={draft}
              disabled={!editable}
              onFocus={handleBaseFocus}
              onChange={handleBaseChange}
              onBlur={handleBaseBlur}
              onKeyDown={handleBaseKeyDown}
              aria-label={`${label} base value`}
              aria-invalid={!!error}
              aria-describedby={error ? `${label}-error` : undefined}
              className={`${editableInputClass(editable, undefined, !!error)} ${uiWidthBaseValue} text-center`}
              autoComplete="off"
            />
          </div>

          {/* Advances */}
          <div
            className={`col-span-4 flex min-w-0 flex-col items-center ${uiColumnPaddingAfterLine} ${uiDividerLeft}`}
          >
            <FormLabel as="span" className={uiFieldLabelGap}>
              Advances
            </FormLabel>
            <div className={`${uiStatGrid} w-full min-w-0 grid-cols-4`}>
              {Array.from({ length: MAX_CHARACTERISTIC_ADVANCES }).map((_, idx) => {
                const filled = idx < advances;
                const cost = tierCosts?.[idx];
                const locked = cost === null;
                const clickable = editable && !locked;
                return (
                  <div key={idx} className={`flex min-w-0 flex-col items-center ${uiStackField}`}>
                    <button
                      type="button"
                      onClick={() => toggleAdvance(idx)}
                      disabled={!clickable}
                      aria-label={`${label} advance ${idx + 1} of ${MAX_CHARACTERISTIC_ADVANCES}${
                        typeof cost === "number"
                          ? `, ${cost} XP`
                          : locked
                            ? ", not available for this career"
                            : ""
                      }`}
                      aria-pressed={filled}
                      tabIndex={clickable ? 0 : -1}
                      className={`aspect-square ${uiWidthAdvanceSquare} ${uiBorderLine} ${uiCornerSmall} flex items-center justify-center transition
                      ${filled ? colourAdvanceFilled : colourAdvanceEmpty}
                      ${
                        clickable
                          ? `cursor-pointer ${colourAdvanceHover} ${uiPressFeedback()} ${uiFocusRing}`
                          : uiDisabledLook
                      }`}
                    />
                    {typeof cost === "number" && (
                      <span className={`${uiTextSizeTiny} ${uiLineFit} ${colourAmberPlain}`}>
                        {cost} XP
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Error message */}
        {error && editable && (
          <div
            id={`${label}-error`}
            className={`${uiTextSizeSmall} ${uiTextError} ${uiSpaceAbove}`}
            role="alert"
          >
            {error}
          </div>
        )}
      </div>

      {pendingAdvances !== null && (
        <ConfirmModal
          title={isUpgrade ? "Upgrade Characteristic" : "Downgrade Characteristic"}
          message={
            <>
              {isUpgrade ? "Upgrade" : "Downgrade"} {label} from {advances} to {pendingAdvances}{" "}
              {pendingAdvances === 1 ? "advance" : "advances"}
              {changedXp !== undefined
                ? isUpgrade
                  ? ` for ${changedXp} XP`
                  : ` and refund ${changedXp} XP`
                : ""}
              ?
            </>
          }
          confirmLabel={isUpgrade ? "Upgrade" : "Downgrade"}
          onConfirm={confirmAdvanceChange}
          onCancel={() => setPendingAdvances(null)}
        />
      )}
    </>
  );
}
