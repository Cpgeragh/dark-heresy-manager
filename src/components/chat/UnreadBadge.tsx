// src/components/chat/UnreadBadge.tsx

import { colourAmberFill } from "../../ui/styles/colourTokens";
import { uiIconSize } from "../../ui/styles/iconStyles";
import { uiTextSizeSmall } from "../../ui/styles/textSizeStyles";
import { uiLineFit, uiWeightStrong } from "../../ui/styles/typographyStyles";

import { uiTinyBoxPadding } from "../../ui/styles/paddingStyles";
import { uiCornerRound } from "../../ui/styles/shapeStyles";
const MAX_SHOWN = 99;

export function UnreadBadge({
  count,
  variant = "pill",
}: {
  count: number;
  variant?: "pill" | "dot";
}) {
  if (count <= 0) return null;

  if (variant === "dot") {
    return (
      <span
        aria-hidden="true"
        className={`${uiIconSize.px10} ${uiCornerRound} ${colourAmberFill} shrink-0`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${uiTextSizeSmall} ${uiTinyBoxPadding} ${colourAmberFill} ${uiCornerRound} ${uiWeightStrong} ${uiLineFit}`}
    >
      {count > MAX_SHOWN ? `${MAX_SHOWN}+` : count}
    </span>
  );
}
