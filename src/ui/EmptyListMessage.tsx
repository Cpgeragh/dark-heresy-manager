import type { ReactNode } from "react";
import { uiAfterHeadingGap, uiTextPlaceholder } from "./styles/editableStyles";
import { uiTextSizeBody, uiTextSizeSmall } from "./styles/textSizeStyles";

interface EmptyListMessageProps {
  children: ReactNode;
  /** The text size: `body` by default, `small` for a line inside a card. */
  size?: "body" | "small";
  /** Leaves out the gap above, for a line that already sits where its list would start. */
  flush?: boolean;
}

/** The line shown in place of a list with nothing in it, under its section heading. */
export function EmptyListMessage({
  children,
  size = "body",
  flush = false,
}: EmptyListMessageProps) {
  const sizeClass = size === "small" ? uiTextSizeSmall : uiTextSizeBody;
  return (
    <p className={`${flush ? "" : `${uiAfterHeadingGap} `}${sizeClass} ${uiTextPlaceholder}`}>
      {children}
    </p>
  );
}
