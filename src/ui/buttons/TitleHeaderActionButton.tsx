import type { ButtonHTMLAttributes } from "react";
import { colourHoverTextPrimary, colourTextMuted } from "../styles/colourTokens";
import { uiDisabledControl, uiFocusRing, uiPressFeedback } from "../styles/buttonStyles";
import { uiCorner } from "../styles/shapeStyles";
import { uiTextSizeHeading } from "../styles/textSizeStyles";

import { uiSquareButtonSize } from "../styles/sizeStyles";
type TitleHeaderActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

/** Shared borderless action used in centred picker and form headers. */
export function TitleHeaderActionButton({
  className = "",
  type = "button",
  disabled,
  ...props
}: TitleHeaderActionButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex ${uiSquareButtonSize} shrink-0 items-center justify-center ${uiCorner} ${uiTextSizeHeading} ${colourTextMuted} ${
        disabled ? "" : colourHoverTextPrimary
      } transition ${uiPressFeedback(!disabled)} ${uiFocusRing} ${uiDisabledControl} ${className}`.trim()}
      {...props}
    />
  );
}
