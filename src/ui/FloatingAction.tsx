import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "./buttons/Button";
import { uiFloatingActionPosition, uiFloatingActionTrim } from "./styles/floatingStyles";

/**
 * A screen's main button on a phone, floating over the page. It is drawn into `spot`, which the
 * screen places outside any sliding list, so a swipe cannot move the button.
 */
export function FloatingAction({
  spot,
  onClick,
  children,
}: {
  spot: HTMLElement | null;
  onClick: () => void;
  children: ReactNode;
}) {
  if (!spot) return null;
  return createPortal(
    <div className={uiFloatingActionPosition}>
      <Button className={uiFloatingActionTrim} onClick={onClick}>
        {children}
      </Button>
    </div>,
    spot
  );
}
