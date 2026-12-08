// src/components/chat/UnreadBadge.tsx

import { colourAmberFill } from "../../ui/styles/colourTokens";
import { uiTextSizeSmall } from "../../ui/styles/textSizeStyles";
import { uiLineFit, uiWeightStrong } from "../../ui/styles/typographyStyles";

import { uiTinyBoxPadding } from "../../ui/styles/paddingStyles";
import { uiCornerRound } from "../../ui/styles/shapeStyles";
const MAX_SHOWN = 99;

export function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;

  return (
    <span
      aria-hidden="true"
      className={`${uiTextSizeSmall} ${uiTinyBoxPadding} ${colourAmberFill} ${uiCornerRound} ${uiWeightStrong} ${uiLineFit}`}
    >
      {count > MAX_SHOWN ? `${MAX_SHOWN}+` : count}
    </span>
  );
}
