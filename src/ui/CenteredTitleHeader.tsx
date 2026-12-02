import type { ReactNode } from "react";
import {
  uiDividerBottom,
  uiModalTitle,
  uiModalTitleAccent,
  uiPanelEdgePadding,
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
      className={`grid grid-cols-[2rem_1fr_2rem] items-center ${uiDividerBottom} ${uiPanelEdgePadding} ${className}`.trim()}
    >
      {left ?? <span aria-hidden />}
      <Heading className={`${uiModalTitle} ${titleSizeClass} ${uiModalTitleAccent}`}>
        {title}
      </Heading>
      {right ?? <span aria-hidden />}
    </div>
  );
}
