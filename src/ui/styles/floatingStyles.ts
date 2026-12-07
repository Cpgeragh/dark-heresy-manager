import { uiBackdropBlur, uiLayerLocal } from "./layerStyles";

/** How far a button floating over the page sits from the right edge of the screen. */
export const uiFloatingEdge = "right-2";

/** Where a screen's main button floats on a phone: on the right, a sixth of the way up. */
export const uiFloatingActionPosition = `fixed bottom-[calc(100svh/6)] ${uiFloatingEdge} ${uiLayerLocal}`;

/** The blurred backing behind a floating button, so a list passing under it stays readable (`primary-action-backdrop` in `index.css`). */
export const uiFloatingActionBackdrop = `primary-action-backdrop ${uiBackdropBlur.behind}`;

/** Room under a list, so its end scrolls clear above the floating button. */
export const uiFloatingActionRoom = "pb-[calc(100svh/6_+_1rem)]";

/** The same room, taken by a floating spot only while a button is floating in it. */
export const uiFloatingSpotRoom = "!mt-0 [&:not(:empty)]:h-[calc(100svh/6_+_1rem)]";
