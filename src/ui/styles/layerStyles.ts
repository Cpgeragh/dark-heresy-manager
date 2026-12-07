// Shared application layers. Native dialogs and supported popovers use the browser top layer.
export const uiLayerLocal = "z-10";
export const uiLayerBackdrop = "z-40";
export const uiLayerForeground = "z-50";

/**
 * The blur behind a backdrop. `page` is for a backdrop the app draws, and `dialog` and `dialogNone`
 * are for the browser's own pop-up backdrop, which only accepts the `backdrop:` spelling. `behind`
 * is for the blur drawn by a `::before` layer, such as the backing of a floating button.
 */
export const uiBackdropBlur = {
  page: "backdrop-blur-sm",
  dialog: "backdrop:backdrop-blur-sm",
  dialogNone: "backdrop:backdrop-blur-none",
  behind: "before:backdrop-blur-sm",
} as const;

/** How long the section drawer, its inner panels and its backdrop take to slide or fade. */
export const uiDrawerDuration = "duration-300";

/** Fades a loading cover in over the same time as the drawer backdrop. */
export const uiDimFadeIn = "animate-dim-in";
