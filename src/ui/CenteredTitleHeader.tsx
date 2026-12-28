import type { ReactNode } from "react";
import {
  uiDividerBottom,
  uiModalTitle,
  uiModalTitleAccent,
  uiPanelEdgePadding,
  uiThreePartRow,
} from "./styles/editableStyles";
import { uiTextSizeLarge, uiTextSizeModalTitle } from "./styles/textSizeStyles";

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
  const titleSizeClass = size === "page" ? uiTextSizeLarge : uiTextSizeModalTitle;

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
