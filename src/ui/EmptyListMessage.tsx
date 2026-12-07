import type { ReactNode } from "react";
import { uiAfterHeadingGap, uiTextPlaceholder } from "./styles/editableStyles";

/** The line shown in place of a list with nothing in it, under its section heading. */
export function EmptyListMessage({ children }: { children: ReactNode }) {
  return (
    <p className={`${uiAfterHeadingGap} text-sm lg:text-base ${uiTextPlaceholder}`}>{children}</p>
  );
}
