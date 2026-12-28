import type { ReactNode } from "react";
import {
  uiThreePartRow,
  uiToolbarTitle,
  uiModalToolbarTitle,
  uiInlineRow,
  uiInlineRowEnd,
  uiDividerBottom,
} from "./styles/editableStyles";
import { uiTitleBarBottomPadding } from "./styles/paddingStyles";

interface TitleToolbarProps {
  title: ReactNode;
  variant?: "page" | "modal";
  left?: ReactNode;
  right?: ReactNode;
  className?: string;
}

export function TitleToolbar({
  title,
  variant = "page",
  left,
  right,
  className = "",
}: TitleToolbarProps) {
  return (
    <div
      data-title-toolbar=""
      className={`${uiThreePartRow} ${uiDividerBottom} ${uiTitleBarBottomPadding} ${className}`.trim()}
    >
      <div className={uiInlineRow}>{left}</div>
      <h2 className={variant === "modal" ? uiModalToolbarTitle : uiToolbarTitle}>{title}</h2>
      <div className={uiInlineRowEnd}>{right}</div>
    </div>
  );
}
