import type { ReactNode } from "react";
import { uiFocusRing } from "../styles/buttonStyles";
import { colourInputAccent } from "../styles/colourTokens";
import { uiTextBody } from "../styles/editableStyles";
import { uiCornerSmall } from "../styles/shapeStyles";
import { RequiredMark } from "./RequiredMark";
import { uiTextSizeBody } from "../styles/textSizeStyles";

import { uiIconSize } from "../styles/iconStyles";
import { uiGapBeside } from "../styles/gapStyles";
interface CheckboxRowProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  required?: boolean;
  /** Extra classes for the row, such as centring. */
  className?: string;
  children: ReactNode;
}

/** A tick box with its sentence: the one checkbox row used by every confirmation and option. */
export function CheckboxRow({
  checked,
  onChange,
  disabled = false,
  required = false,
  className = "",
  children,
}: CheckboxRowProps) {
  return (
    <label
      className={`flex items-start ${uiGapBeside} ${uiTextSizeBody} ${uiTextBody} ${
        disabled ? "" : "cursor-pointer"
      } ${className}`.trim()}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        required={required}
        onChange={(event) => onChange(event.target.checked)}
        className={`mt-0.5 ${uiIconSize.px16} shrink-0 lg:mt-1 ${uiCornerSmall} ${colourInputAccent} ${uiFocusRing}`}
      />
      <span>
        {children}
        {required && (
          <>
            {" "}
            <RequiredMark />
          </>
        )}
      </span>
    </label>
  );
}
