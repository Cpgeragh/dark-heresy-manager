// src/components/Stepper.tsx

import { useState, useCallback } from "react";
import { useReturnFocusAfterEdit } from "../hooks/useReturnFocusAfterEdit";
import { IconButton } from "../ui/buttons/IconButton";
import { MinusIcon } from "../ui/icons/MinusIcon";
import { PlusIcon } from "../ui/icons/PlusIcon";
import {
  uiEditableValueHover,
  uiFocusRingInset,
  uiIconButtonIconSize,
} from "../ui/styles/buttonStyles";
import { colourFillRow, colourTextPrimary } from "../ui/styles/colourTokens";
import { uiDividerLeft } from "../ui/styles/editableStyles";
import { uiStepperField } from "../ui/styles/fieldStyles";
import { uiTextSizeNumber } from "../ui/styles/textSizeStyles";
import { uiWeightStrong } from "../ui/styles/typographyStyles";

import { uiCounterSize } from "../ui/styles/sizeStyles";
import { uiCorner } from "../ui/styles/shapeStyles";
interface StepperProps {
  value: number;
  min?: number;
  max?: number;
  editable: boolean;
  onChange: (value: number) => void;
  /** Extra Tailwind classes applied to the value display (e.g. danger colour). */
  dangerClassName?: string;
}

/**
 * A +/- stepper for non-negative integers.
 * - Buttons increment/decrement, clamped to `min` (default 0) and `max` (if provided).
 * - Clicking the value opens an inline input for manual entry.
 * - Enter or blur commits; Escape cancels.
 * - Invalid/negative input is clamped to `min`.
 */
export function Stepper({
  value,
  min = 0,
  max,
  editable,
  onChange,
  dangerClassName,
}: StepperProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const { valueRef, markReturn } = useReturnFocusAfterEdit(editing);

  const commit = useCallback(
    (raw: string) => {
      const parsed = parseInt(raw, 10);
      const clamped = isNaN(parsed) ? 0 : Math.max(min, Math.round(parsed));
      const next = max !== undefined ? Math.min(max, clamped) : clamped;
      onChange(next);
      setEditing(false);
    },
    [min, max, onChange]
  );

  const handleClick = useCallback(() => {
    if (!editable) return;
    setDraft(String(value));
    setEditing(true);
  }, [editable, value]);

  const handleBlur = useCallback(() => commit(draft), [commit, draft]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") commit(draft);
      if (e.key === "Escape") setEditing(false);
    },
    [commit, draft]
  );

  const adjust = useCallback(
    (delta: number) => {
      if (!editable) return;
      const next = Math.max(min, value + delta);
      onChange(max !== undefined ? Math.min(max, next) : next);
    },
    [editable, min, max, value, onChange]
  );

  const btnClass = `h-full ${uiCounterSize.stepper.button} ${uiFocusRingInset}`;
  const dividerClass = `self-stretch my-2 ${uiDividerLeft}`;
  const valueClass = `flex items-center justify-center h-full ${uiCounterSize.stepper.value} px-1.5 text-center ${uiTextSizeNumber} ${uiWeightStrong} select-none transition-colors ${
    dangerClassName || colourTextPrimary
  }`;

  return (
    <div className={`inline-flex items-center ${uiCounterSize.stepper.height} ${uiCorner} ${colourFillRow}`}>
      <IconButton
        label="Decrease"
        icon={<MinusIcon className={uiIconButtonIconSize.md} />}
        disabled={!editable}
        aria-disabled={!editable}
        onClick={() => adjust(-1)}
        className={btnClass}
      />

      <div aria-hidden="true" className={dividerClass} />

      {editing ? (
        <input
          type="text"
          inputMode="numeric"
          autoFocus
          onFocus={(e) => e.target.select()}
          value={draft}
          size={Math.max(2, draft.length)}
          onChange={(e) => {
            const digitsOnly = e.target.value.replace(/\D/g, "");
            if (max !== undefined && digitsOnly !== "" && parseInt(digitsOnly, 10) > max) return;
            setDraft(digitsOnly);
          }}
          onBlur={handleBlur}
          onKeyDown={(e) => {
            markReturn(e);
            handleKeyDown(e);
          }}
          className={uiStepperField}
          autoComplete="off"
        />
      ) : editable ? (
        <button
          ref={valueRef}
          type="button"
          onClick={handleClick}
          aria-label={`Edit value, currently ${value}`}
          title="Click to edit"
          className={`${valueClass} cursor-pointer ${uiEditableValueHover} ${uiFocusRingInset}`}
        >
          {value}
        </button>
      ) : (
        <span className={valueClass}>{value}</span>
      )}

      <div aria-hidden="true" className={dividerClass} />

      <IconButton
        label="Increase"
        icon={<PlusIcon className={uiIconButtonIconSize.md} />}
        disabled={!editable}
        aria-disabled={!editable}
        onClick={() => adjust(1)}
        className={btnClass}
      />
    </div>
  );
}
