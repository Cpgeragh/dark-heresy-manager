import { uiCorner } from "./shapeStyles";
import { uiTextSizeBody, uiTextSizeSmall, uiTextSizeTiny } from "./textSizeStyles";
import { uiLineFit, uiWeightMedium } from "./typographyStyles";
import { uiChipControlPadding } from "./paddingStyles";
import { uiGapPair } from "./gapStyles";
export type ChipSize = "sm" | "md" | "lg" | "control";

const SIZE_CLASSES: Record<ChipSize, string> = {
  lg: `h-8 px-3 pt-px ${uiTextSizeBody} lg:h-9 lg:px-4`,
  md: `h-6 px-1.5 pt-px ${uiTextSizeSmall} lg:px-2`,
  sm: `h-5 px-1 pt-px ${uiTextSizeTiny} lg:px-1.5`,
  control: `${uiChipControlPadding} ${uiTextSizeSmall}`,
};

const BASE_CLASS = `inline-flex items-center justify-center ${uiGapPair} ${uiCorner} border !border-transparent ${uiWeightMedium} ${uiLineFit} whitespace-nowrap`;

export interface ChipStyleOptions {
  size?: ChipSize;
  className?: string;
}

export function chipClassName({ size = "md", className }: ChipStyleOptions = {}) {
  return [BASE_CLASS, SIZE_CLASSES[size], className].filter(Boolean).join(" ");
}
