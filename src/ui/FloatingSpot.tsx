import { useState, type ReactNode } from "react";
import { FloatingSpotContext } from "../context/FloatingSpotContext";
import { uiFloatingSpotRoom } from "./styles/floatingStyles";

/**
 * Offers the screens inside it a place for their floating button, outside anything that slides, and
 * leaves room under the page while a button is floating there.
 */
export function FloatingSpot({ children }: { children: ReactNode }) {
  const [spot, setSpot] = useState<HTMLDivElement | null>(null);
  return (
    <FloatingSpotContext.Provider value={spot}>
      {children}
      <div ref={setSpot} className={uiFloatingSpotRoom} />
    </FloatingSpotContext.Provider>
  );
}

/** Keeps buttons inside from floating, for a layout that is not the one a phone shows. */
export function NoFloating({ children }: { children: ReactNode }) {
  return <FloatingSpotContext.Provider value={null}>{children}</FloatingSpotContext.Provider>;
}
