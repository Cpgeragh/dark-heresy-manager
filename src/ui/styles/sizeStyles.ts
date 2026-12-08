// src/ui/styles/sizeStyles.ts
// Every fixed width and height in the app is named here, so no screen types its own.
// Maximum widths of pop-ups and pages are in widthStyles.ts, icon sizes in iconStyles.ts.

/** The square of a small icon button: close, title bar action, toast control, scroll to top, side menu. */
export const uiSquareButtonSize = "h-8 w-8";

/** A round portrait or avatar: the portrait upload, the chat avatar and the error circle. */
export const uiAvatarSize = "h-12 w-12 lg:h-14 lg:w-14";

/** The tallest every pop-up grows. A pop-up that scrolls inside itself stops here. */
export const uiPopupMaxHeight = "max-h-[85vh]";

/** The height of a pop-up that keeps one size whatever it holds, such as a picker. */
export const uiPopupFixedHeight = "h-[85vh]";

/** The least width of a small box of one value, such as a stat or an ammunition count. */
export const uiValueBoxMinWidth = "min-w-[36px] lg:min-w-[44px]";

/**
 * The least height of a whole screen. The small viewport height is used, so a short page in a
 * phone's browser tab fits the visible area while the address bar shows.
 */
export const uiScreenHeight = "min-h-svh";

/** The room kept for a section while its content loads. */
export const uiPlaceholderMinHeight = "min-h-48";

/** The least height of a control that is easy to tap. */
export const uiTouchHeight = "min-h-11";

/**
 * The one scale of a counter: three sizes that stay the same at every screen width.
 * `button` is the plus and minus buttons, `display` the least width of the number between them,
 * `field` the box typed into, and `stepper` the pill of the Stepper, which uses the middle size.
 */
export const uiCounterSize = {
  xs: { button: "h-5 w-5", display: "min-w-5", field: "h-5 w-8" },
  sm: { button: "h-7 w-7", display: "min-w-8", field: "h-7 w-12" },
  md: { button: "h-9 w-9", display: "min-w-8", field: "h-9 w-14" },
  stepper: { pill: "h-9", button: "w-9", value: "min-w-9" },
} as const;
