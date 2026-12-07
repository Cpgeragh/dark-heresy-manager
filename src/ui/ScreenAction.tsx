import { useContext } from "react";
import { FloatingSpotContext } from "../context/FloatingSpotContext";
import { DESKTOP_LAYOUT_QUERY, useMediaQuery } from "../hooks/useMediaQuery";
import { AddButton } from "./buttons/AddButton";
import { ViewButton } from "./buttons/ViewButton";
import { FloatingAction } from "./FloatingAction";

/**
 * A heading's main button: the glowing plus, or the eye where nothing can be changed. It sits on
 * the heading on a wide screen and floats on a phone.
 */
export function ScreenAction({
  label,
  view = false,
  size,
  onClick,
}: {
  label: string;
  view?: boolean;
  size?: "sm" | "md";
  onClick: () => void;
}) {
  const isWide = useMediaQuery(DESKTOP_LAYOUT_QUERY);
  const spot = useContext(FloatingSpotContext);
  if (isWide) {
    const ActionButton = view ? ViewButton : AddButton;
    return <ActionButton label={label} size={size} glow="red" onClick={onClick} />;
  }
  return <FloatingAction spot={spot} label={label} view={view} onClick={onClick} />;
}

/** A heading's Add button, or its View button where nothing can be changed. */
export function ScreenAddButton({
  editable,
  add,
  view,
  size,
  onClick,
}: {
  editable: boolean;
  add: string;
  view: string;
  size?: "sm" | "md";
  onClick: () => void;
}) {
  return (
    <ScreenAction label={editable ? add : view} view={!editable} size={size} onClick={onClick} />
  );
}
