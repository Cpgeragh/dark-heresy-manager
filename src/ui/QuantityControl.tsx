// src/ui/QuantityControl.tsx
// Inline quantity editor: decrement button, click-to-type display, increment button.

import { useQuantityEdit } from "../hooks/useQuantityEdit";
import { useReturnFocusAfterEdit } from "../hooks/useReturnFocusAfterEdit";
import { MinusIcon } from "./icons/MinusIcon";
import { PlusIcon } from "./icons/PlusIcon";
import { uiEditableValueHover, uiFocusRing, uiStepButtonColour } from "./styles/buttonStyles";
import { counterFieldClass, type CounterFieldSize } from "./styles/fieldStyles";
import { colourTextPrimary } from "./styles/colourTokens";
import { uiCornerSmall } from "./styles/shapeStyles";
import { uiIconSize } from "./styles/iconStyles";

interface Props {
  quantity: number;
  editable: boolean;
  onUpdate: (qty: number) => void;
  /**
   * Visual size variant:
   *  "xs" → w-5/h-5 buttons, text-xs display             (ammo cells and magazine rounds)
   *  "sm" → w-5/h-5 buttons from sm, text-sm display     (grenades and quantity rows)
   *  "md" → w-6/h-6 buttons from sm, text-base display   (consumables and drugs)   [default]
   */
  size?: CounterFieldSize;
}

const SIZE = {
  xs: {
    btn: "w-5 h-5 text-xs",
    display: "text-xs min-w-[1.25rem]",
  },
  sm: {
    btn: "w-7 h-7 sm:w-5 sm:h-5 lg:w-7 lg:h-7 text-sm sm:text-xs lg:text-sm",
    display: "text-sm lg:text-base min-w-[2rem]",
  },
  md: {
    btn: "w-9 h-9 sm:w-6 sm:h-6 lg:w-8 lg:h-8 text-lg sm:text-sm lg:text-base",
    display: "text-base lg:text-lg min-w-[2rem]",
  },
} as const;

export function QuantityControl({ quantity, editable, onUpdate, size = "md" }: Props) {
  const sizeStyles = SIZE[size];
  const { editing, draft, setDraft, start, commit, handleKeyDown } = useQuantityEdit(
    quantity,
    onUpdate
  );
  const { valueRef, markReturn } = useReturnFocusAfterEdit(editing);

  return (
    <div className="flex items-center gap-1">
      {editable && (
        <button
          type="button"
          onClick={() => onUpdate(Math.max(0, quantity - 1))}
          aria-label="Decrease quantity"
          className={`${sizeStyles.btn} ${uiCornerSmall} ${uiStepButtonColour} leading-none flex items-center justify-center`}
        >
          <MinusIcon className={uiIconSize.inline} />
        </button>
      )}

      {editable && editing ? (
        <input
          type="text"
          autoFocus
          value={draft}
          inputMode="numeric"
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
          onBlur={commit}
          onKeyDown={(e) => {
            markReturn(e);
            handleKeyDown(e);
          }}
          className={counterFieldClass(size)}
          autoComplete="off"
        />
      ) : editable ? (
        <button
          ref={valueRef}
          type="button"
          onClick={start}
          aria-label={`Edit quantity, currently ${quantity}`}
          title="Click to set quantity"
          className={`${sizeStyles.display} font-code ${colourTextPrimary} text-center cursor-pointer ${uiEditableValueHover} ${uiCornerSmall} ${uiFocusRing}`}
        >
          {quantity}
        </button>
      ) : (
        <span className={`${sizeStyles.display} font-code ${colourTextPrimary} text-center`}>
          {quantity}
        </span>
      )}

      {editable && (
        <button
          type="button"
          onClick={() => onUpdate(quantity + 1)}
          aria-label="Increase quantity"
          className={`${sizeStyles.btn} ${uiCornerSmall} ${uiStepButtonColour} leading-none flex items-center justify-center`}
        >
          <PlusIcon className={uiIconSize.inline} />
        </button>
      )}
    </div>
  );
}
