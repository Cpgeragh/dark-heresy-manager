// src/ui/styles/textSizeStyles.ts
// Every text size in the app is named here, so no screen types its own. Each step holds the size
// on a phone and the size from the large breakpoint (1024 pixels) up.

/** Chip captions, field notes and the smallest labels: 10px, then 12px. */
export const uiTextSizeTiny = "text-[10px] lg:text-xs";

/** Metadata lines, notes, error lines and small buttons: 12px, then 14px. */
export const uiTextSizeSmall = "text-xs lg:text-sm";

/** Tiny labels that grow from 10px to 12px at the small breakpoint. */
export const uiTextSizeTinyAtSmall = "text-[10px] sm:text-xs";

/** Small labels that grow from 12px to 14px at the small breakpoint. */
export const uiTextSizeSmallAtSmall = "text-xs sm:text-sm";

/** Compact mobile tab labels and summary rows grow at the same breakpoint as timeline labels. */
export const uiTextSizeCompactTab = uiTextSizeTinyAtSmall;
export const uiTextSizeSummaryRow = uiTextSizeSmallAtSmall;

/** Paragraphs, row names, form fields and normal buttons: 14px, then 16px. */
export const uiTextSizeBody = "text-sm lg:text-base";

/** Card names, large buttons and the labels above numbers: 16px, then 18px. */
export const uiTextSizeLarge = "text-base lg:text-lg";

/** Page titles, window titles and error headlines: 18px, then 20px. */
export const uiTextSizeHeading = "text-lg lg:text-xl";

/** A number shown on its own, such as a characteristic or a stepper value: 20px, then 24px. */
export const uiTextSizeNumber = "text-xl lg:text-2xl";

/** The experience totals: 20px, then 24px from 640 pixels, then 30px. */
export const uiTextSizeNumberBig = "text-xl sm:text-2xl lg:text-3xl";

/** The loading screen title and the loading dots: 36px at every width. */
export const uiTextSizeDisplay = "text-4xl";

/** The Vitals tab labels above their numbers: 12px, then 16px. */
export const uiTextSizeVitalsLabel = "text-xs lg:text-base";

/** The plus and minus symbols inside a stepper, which grows with the stepper: 18px, then 24px. */
export const uiTextSizeStepperSymbol = "text-lg lg:text-2xl";

/** The small counter's buttons, which shrink between 640 and 1024 pixels: 14px, 12px, then 14px. */
export const uiTextSizeCounterButtonSmall = "text-sm sm:text-xs lg:text-sm";

/** The medium counter's buttons, which shrink between 640 and 1024 pixels: 18px, 14px, then 16px. */
export const uiTextSizeCounterButtonMedium = "text-lg sm:text-sm lg:text-base";

/** The title in a toolbar, which steps up at 640 pixels and again at 1024: 14px, 16px, then 18px. */
export const uiTextSizeToolbarTitle = "text-sm sm:text-base lg:text-lg";

/** Pop-up titles are 18px below 1024 pixels and 22px from 1024 pixels. */
export const uiTextSizeModalTitle = "text-lg lg:text-[22px]";

/** The labels in the experience summary: 10px, then 14px from 640 pixels, then 16px. */
export const uiTextSizeXpSummaryLabel = "text-[10px] sm:text-sm lg:text-base";

/** The small line under the title on the loading screen. */
export const uiTextSizeSplashTagline = "text-[0.6rem]";

/** A stat chip caption, which follows the width of the screen so the chip never overflows. */
export const uiTextSizeStatCaptionFit = "!text-[clamp(8px,2.5vw,10px)] lg:!text-xs";

/** A stat chip value, which follows the width of the screen so the chip never overflows. */
export const uiTextSizeStatValueFit =
  "[&>span:last-child]:!text-[clamp(9px,2.8vw,12px)] lg:[&>span:last-child]:!text-xs";
