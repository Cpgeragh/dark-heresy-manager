// src/ui/buttons/ToggleButton.tsx
// One button in a pick-one row, such as craftsmanship or a weapon profile. The unselected look, the
// size and the behaviour are shared; the caller passes the selected colour and any layout classes.

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { colourToggleUnselected, colourToggleUnselectedHover } from "../styles/colourTokens";
import {
  uiButtonSizes,
  uiDisabledControl,
  uiFocusRing,
  uiPressFeedback,
  type ButtonSize,
} from "../styles/buttonStyles";
import { uiCorner } from "../styles/shapeStyles";
import { uiWeightMedium } from "../styles/typographyStyles";
import { uiBorderLine } from "../styles/borderStyles";

const TOGGLE_BASE = `${uiCorner} ${uiBorderLine} ${uiWeightMedium} transition ${uiFocusRing} ${uiDisabledControl}`;

const TOGGLE_UNSELECTED = colourToggleUnselected;

/** Classes for a pick-one button, for a caller that cannot use a button element, such as a radio label. */
export function toggleButtonClass(
  selected: boolean,
  selectedClassName: string,
  className = "",
  interactive = true,
  size?: ButtonSize
) {
  return [
    TOGGLE_BASE,
    selected
      ? selectedClassName
      : `${TOGGLE_UNSELECTED} ${interactive ? colourToggleUnselectedHover : ""}`,
    uiPressFeedback(interactive),
    size ? uiButtonSizes[size] : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

interface ToggleButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "className" | "type" | "aria-pressed"
> {
  selected: boolean;
  /** Colour classes shown while selected. */
  selectedClassName: string;
  /** The padding and text size, the same sizes `Button` uses. */
  size?: ButtonSize;
  /** Layout classes. */
  className?: string;
  children: ReactNode;
}

export function ToggleButton({
  selected,
  selectedClassName,
  size,
  className,
  children,
  disabled,
  ...rest
}: ToggleButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      className={toggleButtonClass(selected, selectedClassName, className, !disabled, size)}
      {...rest}
    >
      {children}
    </button>
  );
}
