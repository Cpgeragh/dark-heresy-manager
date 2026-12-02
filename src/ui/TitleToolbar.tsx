import type { ReactNode } from "react";
import { uiSectionShell, uiThreePartRow, uiToolbarTitle } from "./styles/editableStyles";

interface TitleToolbarProps {
  title: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
  className?: string;
}

export function TitleToolbar({ title, left, right, className = "" }: TitleToolbarProps) {
  return (
    <div className={`${uiSectionShell} ${uiThreePartRow} p-2 ${className}`.trim()}>
      <div className="flex items-center justify-start">{left}</div>
      <h2 className={uiToolbarTitle}>{title}</h2>
      <div className="flex items-center justify-end">{right}</div>
    </div>
  );
}
