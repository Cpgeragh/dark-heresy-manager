// src/ui/Divider.tsx
// The shared grey line that separates two blocks, with no content of its own.

import { uiDividerTop } from "./styles/editableStyles";

interface DividerProps {
  /** Extra classes for the line's width or margin. */
  className?: string;
}

export function Divider({ className = "" }: DividerProps) {
  return <div className={`${uiDividerTop} ${className}`.trim()} />;
}
