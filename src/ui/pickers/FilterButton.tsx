import type { ReactNode } from "react";
import { uiSectionShell } from "../styles/editableStyles";
import {
  uiFocusRing,
  uiHoverSurface,
  uiPressFeedback,
  uiButtonSizes,
} from "../styles/buttonStyles";
import { colourTextPrimary } from "../styles/colourTokens";

interface FilterButtonProps {
  children: ReactNode;
  onClick: () => void;
  className?: string;
}

/** Button in a picker's filter row: centred words, the card border and fill, no arrow. */
export function FilterButton({ children, onClick, className = "" }: FilterButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${uiSectionShell} ${uiButtonSizes.xs} text-center ${colourTextPrimary} transition ${uiHoverSurface} ${uiPressFeedback()} ${uiFocusRing} ${className}`.trim()}
    >
      {children}
    </button>
  );
}
