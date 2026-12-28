// src/ui/styles/buttonStyles.ts

import {
  colourBorderFuchsia,
  colourBorderRed,
  colourCustomEntryText,
  colourEnabledHoverFuchsiaTint,
  colourEnabledHoverRedTint,
  colourEnabledHoverSlateSurface,
  colourEnabledHoverTextBody,
  colourFillRaised,
  colourHeadingAccent,
  colourHoverAccentTint,
  colourHoverRaised,
  colourHoverSurface,
  colourHoverTextPrimary,
  colourOverlayHoverSurface,
  colourPrimaryActionHoverTint,
  colourPrimaryActionIconGlow,
  colourRowFocusSurface,
  colourRowFocusWithinSurface,
  colourRowHoverSurface,
  colourTextBody,
  colourTextPlaceholder,
} from "./colourTokens";
import { uiBorderThick } from "./borderStyles";
import { uiCorner, uiCornerRound } from "./shapeStyles";
import { uiIconSize } from "./iconStyles";
import { uiTinyBoxPadding } from "./paddingStyles";
import { uiTextSizeLarge, uiTextSizeSmall } from "./textSizeStyles";

const PRESS_FEEDBACK = "active:scale-press motion-reduce:active:scale-100";

/** Shared press feedback for every interactive control. */
export function uiPressFeedback(interactive = true): string {
  return interactive ? PRESS_FEEDBACK : "";
}

export { colourHoverSurface as uiHoverSurface };

export const uiFocusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500";

/** The same ring drawn inside the element, for a control stretched over a card. */
export const uiFocusRingInset = `${uiFocusRing} focus-visible:ring-inset`;

export const uiFocusWithinRing =
  "focus-within:outline-none focus-within:ring-2 focus-within:ring-red-500";

export const uiDisabledControl = "disabled:cursor-not-allowed disabled:opacity-50";

export const uiDisabledLook = "cursor-not-allowed opacity-50";

/** Hover and press feedback for a card that is one big link: the neutral button's slate fill and shrink. */
export const uiCardLinkFeedback = `${colourHoverSurface} ${uiPressFeedback()} ${uiFocusRing} transition`;

/** The same feedback for a card whose link is an overlay, so the card reacts to the link under it. */
export const uiCardOverlayLinkFeedback = `${colourOverlayHoverSurface} has-[a:active]:scale-press motion-reduce:has-[a:active]:scale-100 transition`;

/** The feedback of a row that is one big link: the card link feedback, but no fill while a button in the row is hovered, and a fill on keyboard focus. */
export const uiRowLinkFeedback = `${colourRowHoverSurface} ${colourRowFocusSurface} active:[&:not(:has(button:active))]:scale-press motion-reduce:active:scale-100 ${uiFocusRing} transition`;

/** The feedback of a row whose link is an overlay: the card overlay feedback, plus a fill while the link has keyboard focus. */
export const uiRowOverlayLinkFeedback = `${uiCardOverlayLinkFeedback} ${colourRowFocusWithinSurface}`;

export const uiDismissButton = `inline-flex items-center justify-center ${colourHeadingAccent} ${colourHoverAccentTint} transition ${uiPressFeedback()} ${uiFocusRing}`;

export type ButtonSize = "xs" | "sm" | "md" | "lg";

/** The padding and text size of a button. `Button` and `ToggleButton` both use these. */
export const uiButtonSizes: Record<ButtonSize, string> = {
  xs: `${uiTinyBoxPadding} ${uiTextSizeSmall}`,
  sm: `px-3 py-1 lg:px-4 lg:py-1.5 ${uiTextSizeSmall}`,
  md: `px-4 py-2 ${uiTextSizeLarge}`,
  lg: `px-4 py-3 ${uiTextSizeLarge}`,
};

/** The three responsive sizes of a button for an action on an owned entry, taller from 640 px and larger from 768 px. */
export const uiEntryActionSize = "sm:h-7 sm:px-2.5 md:h-8 md:px-3 md:text-sm";

/** The fill and hover of a plus or minus button on a counter or a quantity editor. */
export const uiStepButtonColour = `${colourFillRaised} ${colourHoverRaised} ${colourTextBody} transition ${uiPressFeedback()} ${uiFocusRing}`;

/** The same plus or minus button when the counter cannot be edited. */
export const uiStepButtonDisabled = `bg-black/10 ${colourTextPlaceholder} ${uiDisabledLook}`;

/** An underlined text link that is really a button, such as Reveal. */
export const uiTextButton = `underline ${colourEnabledHoverTextBody} transition ${uiPressFeedback()} ${uiFocusRing} ${uiDisabledControl}`;

/** The dimming hover of a chip or coloured text button. */
export const uiOpacityHover = "hover:opacity-80";

/** Hover and press feedback for a button that looks like a text box, such as a picker field. */
export function uiFieldButtonFeedback(interactive = true): string {
  return interactive ? `${colourEnabledHoverSlateSurface} ${uiPressFeedback()}` : "";
}

export function uiChipButtonState(interactive = true): string {
  return `transition ${interactive ? uiOpacityHover : ""} ${uiFocusRing} ${uiDisabledControl}`;
}

export const uiEditableValueHover = `${colourHoverTextPrimary} hover:underline decoration-slate-500 decoration-dotted underline-offset-2`;

/** Header of a tappable card whose hover feedback belongs to its overlay button. */
export const uiCardTapHeader = "transition";

/** Icon size inside an icon button, matched to the button's own size. */
export const uiIconButtonIconSize = { md: uiIconSize.px18, sm: uiIconSize.px16 } as const;

const uiIconButtonBase = `inline-flex items-center justify-center ${uiCorner} border ${colourHeadingAccent} ${colourEnabledHoverRedTint} transition shrink-0 ${uiFocusRing}`;

export const uiIconButtonCompact = `${uiIconButtonBase} p-1`;

export const uiIconButton = `${uiIconButtonBase} p-1.5`;

/** With no outline to fill the space, the icon inside is drawn a sixth larger, so an 18px icon reads as 21px. */
const uiBorderlessIconScale = "[&>svg]:scale-[1.166667]";

/** The default icon button look. The transparent border keeps its size and its focus ring. */
export const uiIconButtonBorderless = `!border-transparent ${uiBorderlessIconScale}`;

/** The borderless icon button look for a link, which has no enabled state to hang the hover tint on. */
export const uiIconButtonLink = `${uiIconButton} ${uiIconButtonBorderless} ${colourHoverAccentTint} ${uiPressFeedback()}`;

/**
 * The info button: the small icon button look, with its line drawn as thick as a full size icon's.
 * The negative margin keeps it taking the room of its icon alone.
 */
export const uiInfoButton = `${uiIconButtonCompact} !border-transparent ${colourHoverAccentTint} ${uiPressFeedback()} -m-[5px] [&>svg]:stroke-[2.625]`;

/**
 * A primary action with four corner brackets (`primary-action-corners` in `index.css`),
 * a glowing red icon and a faint red tint on hover. The compact size fits within sections.
 */
const primaryActionButton = `primary-action-corners relative !border-transparent after:transition-colors enabled:hover:!bg-transparent enabled:hover:before:opacity-100 ${colourPrimaryActionHoverTint} ${colourPrimaryActionIconGlow}`;
export const uiPrimaryActionButton = `${primaryActionButton} h-11 w-11`;
export const uiPrimaryActionButtonCompact = `${primaryActionButton} h-9 w-9`;
export const uiPrimaryActionIconSize = { md: uiIconSize.px24, sm: uiIconSize.px21 } as const;

/**
 * The plus on a portrait: a small full circle, 24px across, with a red outline and the same glowing plus
 * as the main action button. The caller positions it.
 */
export const uiPortraitPlusButton = `h-6 w-6 ${uiCornerRound} ${uiBorderThick} ${colourBorderRed} ${colourHoverAccentTint} ${colourPrimaryActionIconGlow} [&>svg]:stroke-[2.75]`;

/** Same shape as uiIconButton, fuchsia instead of red, for a DM's off-catalogue custom-entry action. */
export const uiIconButtonCustom = `inline-flex items-center justify-center ${uiCorner} border ${colourBorderFuchsia} ${colourCustomEntryText} ${colourEnabledHoverFuchsiaTint} ${uiPressFeedback()} transition p-1.5 shrink-0 ${uiFocusRing}`;
