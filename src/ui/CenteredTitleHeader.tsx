import type { ReactNode } from "react";
import {
  uiDividerBottom,
  uiModalTitle,
  uiModalTitleAccent,
  uiPanelEdgePadding,
  uiThreePartRow,
} from "./styles/editableStyles";

interface CenteredTitleHeaderProps {
  as?: "h1" | "h2";
  className?: string;
  left?: ReactNode;
  right?: ReactNode;
  size?: "modal" | "page";
  title: ReactNode;
}

export function CenteredTitleHeader({
  as: Heading = "h2",
  className = "",
  left,
  right,
  size = "modal",
  title,
}: CenteredTitleHeaderProps) {
  const titleSizeClass = size === "page" ? "text-base lg:text-lg" : "text-sm lg:text-base";

  return (
    <div
      className={`${uiThreePartRow} ${uiDividerBottom} ${uiPanelEdgePadding} ${className}`.trim()}
    >
      {left ?? <span aria-hidden />}
      <Heading className={`${uiModalTitle} ${titleSizeClass} ${uiModalTitleAccent}`}>
        {title}
      </Heading>
      {right ?? <span aria-hidden />}
    </div>
  );
}
