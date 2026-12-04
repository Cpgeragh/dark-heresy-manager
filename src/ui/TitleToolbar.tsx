import type { ReactNode } from "react";
import {
  uiSectionShell,
  uiThreePartRow,
  uiToolbarTitle,
  uiInlineRow,
  uiInlineRowEnd,
} from "./styles/editableStyles";

interface TitleToolbarProps {
  title: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
  className?: string;
}

export function TitleToolbar({ title, left, right, className = "" }: TitleToolbarProps) {
  return (
    <div className={`${uiSectionShell} ${uiThreePartRow} p-2 ${className}`.trim()}>
      <div className={uiInlineRow}>{left}</div>
      <h2 className={uiToolbarTitle}>{title}</h2>
      <div className={uiInlineRowEnd}>{right}</div>
    </div>
  );
}
