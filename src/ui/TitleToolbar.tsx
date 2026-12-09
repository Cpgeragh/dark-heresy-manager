import type { ReactNode } from "react";
import {
  uiThreePartRow,
  uiToolbarTitle,
  uiInlineRow,
  uiInlineRowEnd,
  uiDividerBottom,
} from "./styles/editableStyles";
import { uiTitleBarBottomPadding } from "./styles/paddingStyles";

interface TitleToolbarProps {
  title: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
  className?: string;
}

export function TitleToolbar({ title, left, right, className = "" }: TitleToolbarProps) {
  return (
    <div data-title-toolbar="" className={`${uiThreePartRow} ${uiDividerBottom} ${uiTitleBarBottomPadding} ${className}`.trim()}>
      <div className={uiInlineRow}>{left}</div>
      <h2 className={uiToolbarTitle}>{title}</h2>
      <div className={uiInlineRowEnd}>{right}</div>
    </div>
  );
}
