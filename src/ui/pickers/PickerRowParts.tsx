// src/ui/pickers/PickerRowParts.tsx

import type { HTMLAttributes } from "react";
import { uiTextBody } from "../styles/editableStyles";

/** A line of plain description text under the name of a picker card. */
export function PickerRowText({ className = "", ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={`text-xs lg:text-sm ${uiTextBody} ${className}`.trim()} {...props} />;
}
