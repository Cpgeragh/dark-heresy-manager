// Shared close control for modals, drawers, and other dismissible surfaces.
// Back navigation and destructive removal controls remain separate.

import type { ButtonHTMLAttributes } from "react";
import { CloseIcon } from "../icons/CloseIcon";
import { colourHoverTextPrimary, colourTextMuted } from "../styles/colourTokens";
import { uiDisabledControl, uiFocusRing, uiPressFeedback } from "../styles/buttonStyles";
import { uiCorner } from "../styles/shapeStyles";
import { uiIconSize } from "../styles/iconStyles";

import { uiSquareButtonSize } from "../styles/sizeStyles";
export type CloseButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label" | "children"
> & {
  ariaLabel?: string;
};

export function CloseButton({
  ariaLabel = "Close",
  className = "",
  type = "button",
  disabled,
  ...props
}: CloseButtonProps) {
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      disabled={disabled}
      className={`inline-flex ${uiSquareButtonSize} shrink-0 items-center justify-center ${uiCorner} ${colourTextMuted} ${
        disabled ? "" : colourHoverTextPrimary
      } transition ${uiPressFeedback(!disabled)} ${uiFocusRing} ${uiDisabledControl} ${className}`.trim()}
      {...props}
    >
      <CloseIcon className={uiIconSize.closeCross} />
    </button>
  );
}
