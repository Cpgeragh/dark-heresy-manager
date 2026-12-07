import { createContext } from "react";

/**
 * Where a screen's floating button is drawn on a phone. `undefined` means the screen offers no
 * spot, so the button floats where it is written; `null` means it is not drawn at all, as for a
 * hidden tab or a wide-screen layout.
 */
export const FloatingSpotContext = createContext<HTMLElement | null | undefined>(undefined);
