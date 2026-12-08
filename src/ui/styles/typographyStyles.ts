// src/ui/styles/typographyStyles.ts
// Every font weight, font face, line height and letter spacing in the app is named here, so no
// screen types its own. Text sizes are in textSizeStyles.ts.

import { colourMetadataLabelText } from "./colourTokens";

/** Chips and pick-one buttons. */
export const uiWeightMedium = "font-medium";

/** Emphasis, buttons, names and labels. */
export const uiWeightStrong = "font-semibold";

/** Titles: the header name, the page title, the splash and the loading dots. */
export const uiWeightBold = "font-bold";

/** Text that returns to the normal weight inside a bolder parent. */
export const uiWeightNormal = "font-normal";

/** The Cinzel face used for titles, tabs and the splash. */
export const uiFontHeading = "font-cinzel";

/** The fixed-width face used for the error details. */
export const uiFontMono = "font-mono";

/** One line of text sized to fit a box: chips, numbers, symbols and the splash lines. */
export const uiLineFit = "leading-none";

/** A name that may wrap onto a second line: compact, without the lines touching. */
export const uiLineName = "leading-tight";

/** The value line in a small stat chip, compact so the chip never grows. */
export const uiLineStatValue = "[&>span:last-child]:leading-tight";

/** A paragraph of reading text, with room between the lines. */
export const uiLineParagraph = "leading-relaxed";

/** A small label in capitals with slightly spaced letters, such as CARD SPENT or a status badge. */
export const uiCapsLabel = "uppercase tracking-wide";

/** Slightly spaced letters on a title that is not in capitals: the header name and the tabs. */
export const uiTrackingTitle = "tracking-wide";

/** The letter spacing of the title on the loading screen. */
export const uiTrackingSplashTitle = "tracking-[0.1em]";

/** The letter spacing of the line under the title on the loading screen. */
export const uiTrackingSplashSubtitle = "tracking-[0.55em]";

/** The letter spacing of the small tagline on the loading screen. */
export const uiTrackingSplashTagline = "tracking-widest";

/** A bold term in a list of terms and their meanings, such as the labels in the Settings pop-ups. */
export const uiDefinitionTerm = `${uiWeightStrong} ${colourMetadataLabelText}`;

/** The slashed zero, so that a 0 in a recovery code is never read as the letter O. */
export const uiSlashedZero = "[font-feature-settings:'zero']";
