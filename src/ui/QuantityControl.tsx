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
import { uiCounterSize } from "./styles/sizeStyles";
import { uiIconSize } from "./styles/iconStyles";
import {
  uiTextSizeBody,
  uiTextSizeCounterButtonMedium,
  uiTextSizeCounterButtonSmall,
  uiTextSizeLarge,
  uiTextSizeSmall,
} from "./styles/textSizeStyles";
import { uiLineFit } from "./styles/typographyStyles";
import { uiGapPair } from "./styles/gapStyles";

interface Props {
  quantity: number;
  editable: boolean;
  onUpdate: (qty: number) => void;
  /**
   * Visual size variant, the same at every screen width (see `uiCounterSize`):
   *  "xs" → 20px buttons, Small display                  (ammo cells and magazine rounds)
   *  "sm" → 28px buttons, Body display                   (grenades and quantity rows)
   *  "md" → 36px buttons, Large display                  (consumables and drugs)   [default]
   */
  size?: CounterFieldSize;
}

const SIZE = {
  xs: {
    btn: `${uiCounterSize.xs.button} ${uiTextSizeSmall}`,
    display: `${uiTextSizeSmall} ${uiCounterSize.xs.display}`,
  },
  sm: {
    btn: `${uiCounterSize.sm.button} ${uiTextSizeCounterButtonSmall}`,
    display: `${uiTextSizeBody} ${uiCounterSize.sm.display}`,
  },
  md: {
    btn: `${uiCounterSize.md.button} ${uiTextSizeCounterButtonMedium}`,
    display: `${uiTextSizeLarge} ${uiCounterSize.md.display}`,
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
    <div className={`flex items-center ${uiGapPair}`}>
      {editable && (
        <button
          type="button"
          onClick={() => onUpdate(Math.max(0, quantity - 1))}
          aria-label="Decrease quantity"
          className={`${sizeStyles.btn} ${uiCornerSmall} ${uiStepButtonColour} ${uiLineFit} flex items-center justify-center`}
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
          className={`${sizeStyles.display} ${colourTextPrimary} text-center cursor-pointer ${uiEditableValueHover} ${uiCornerSmall} ${uiFocusRing}`}
        >
          {quantity}
        </button>
      ) : (
        <span className={`${sizeStyles.display} ${colourTextPrimary} text-center`}>{quantity}</span>
      )}

      {editable && (
        <button
          type="button"
          onClick={() => onUpdate(quantity + 1)}
          aria-label="Increase quantity"
          className={`${sizeStyles.btn} ${uiCornerSmall} ${uiStepButtonColour} ${uiLineFit} flex items-center justify-center`}
        >
          <PlusIcon className={uiIconSize.inline} />
        </button>
      )}
    </div>
  );
}
