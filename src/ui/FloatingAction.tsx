import { createPortal } from "react-dom";
import { AddButton } from "./buttons/AddButton";
import { ViewButton } from "./buttons/ViewButton";
import { uiFloatingActionBackdrop, uiFloatingActionPosition } from "./styles/floatingStyles";

/**
 * A screen's main button on a phone, floating over the page: the plus, or the eye where nothing can
 * be changed, with `label` as its name. It is drawn into `spot`, which the screen places outside
 * any sliding list, so a swipe cannot move the button. With no spot offered (`undefined`) it floats
 * where it is written; while the spot is `null` it is not drawn.
 */
export function FloatingAction({
  spot,
  label,
  view = false,
  onClick,
}: {
  spot: HTMLElement | null | undefined;
  label: string;
  view?: boolean;
  onClick: () => void;
}) {
  if (spot === null) return null;
  const ActionButton = view ? ViewButton : AddButton;
  const button = (
    <div className={`${uiFloatingActionPosition} ${uiFloatingActionBackdrop}`}>
      <ActionButton label={label} primary onClick={onClick} />
    </div>
  );
  return spot ? createPortal(button, spot) : button;
}
