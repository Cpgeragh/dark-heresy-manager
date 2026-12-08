// src/ui/buttons/Button.tsx
// Shared action button. Standardises variant, size, radius, focus, press feedback, and disabled
// and loading styling so the standalone action buttons across the app stay consistent.
//
// NOT for: icon buttons, toggle chips, tab buttons, steppers/quantity controls,
// picker rows, or expandable card headers; those are their own components.

import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { glowPulseVars, uiGlowPulse, type GlowPulseColour } from "../styles/glowPulseStyles";
import {
  colourButtonDanger,
  colourButtonGhost,
  colourButtonNeutralOutline,
  colourButtonPrimary,
  colourButtonSecondary,
  colourButtonSuccessOutline,
  colourButtonWarningGhost,
  colourButtonWarningOutline,
  colourCareerBranchOutline,
  colourCareerBranchOutlineMuted,
  colourCareerPathOutline,
  colourCareerPathOutlineMuted,
} from "../styles/colourTokens";
import {
  uiButtonSizes,
  uiDisabledControl,
  uiFocusRing,
  uiPressFeedback,
  type ButtonSize,
} from "../styles/buttonStyles";
import { LoadingDots } from "../LoadingDots";
import { usePendingClick } from "../usePendingClick";
import { uiCorner } from "../styles/shapeStyles";
import { uiWeightStrong } from "../styles/typographyStyles";
import { uiGapPair } from "../styles/gapStyles";

export type ButtonVariant =
  | "primary"
  | "careerPath"
  | "careerPathMuted"
  | "careerBranch"
  | "careerBranchMuted"
  | "secondary"
  | "ghost"
  | "neutral"
  | "danger"
  | "warning"
  | "warningOutline"
  | "warningGhost"
  | "success"
  | "successOutline";

export type { ButtonSize };

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Glows and fades in this colour to draw the eye to an action that is available. */
  pulse?: GlowPulseColour;
  /** Shows moving dots after the label at full brightness and blocks clicks while work is in progress. */
  loading?: boolean;
  /** Label shown with the dots while loading. Defaults to the normal label. */
  loadingLabel?: ReactNode;
  /** A handler that returns a promise keeps the button in its loading state until it settles. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => unknown;
  children: ReactNode;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: colourButtonPrimary,
  careerPath: colourCareerPathOutline,
  careerPathMuted: colourCareerPathOutlineMuted,
  careerBranch: colourCareerBranchOutline,
  careerBranchMuted: colourCareerBranchOutlineMuted,
  secondary: colourButtonSecondary,
  ghost: colourButtonGhost,
  neutral: colourButtonNeutralOutline,
  danger: colourButtonDanger,
  warning: colourButtonWarningOutline,
  warningOutline: colourButtonWarningOutline,
  warningGhost: colourButtonWarningGhost,
  success: colourButtonSuccessOutline,
  successOutline: colourButtonSuccessOutline,
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  pulse,
  loading = false,
  loadingLabel,
  type = "button",
  className = "",
  disabled,
  onClick,
  style,
  children,
  ...rest
}: ButtonProps) {
  const { pending, handleClick } = usePendingClick(onClick);
  const busy = loading || pending;

  return (
    <button
      type={type}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      className={[
        `inline-flex items-center justify-center ${uiGapPair} whitespace-nowrap ${uiCorner} ${uiWeightStrong} transition`,
        busy ? "cursor-wait" : uiDisabledControl,
        uiPressFeedback(!disabled && !busy),
        uiFocusRing,
        VARIANTS[variant],
        uiButtonSizes[size],
        fullWidth ? "w-full" : "",
        pulse ? uiGlowPulse : "",
        className,
      ].join(" ")}
      style={pulse ? { ...glowPulseVars(pulse), ...style } : style}
      onClick={handleClick}
      {...rest}
    >
      {busy ? (
        <span>
          {loadingLabel ?? children}
          <LoadingDots />
        </span>
      ) : (
        children
      )}
    </button>
  );
}
