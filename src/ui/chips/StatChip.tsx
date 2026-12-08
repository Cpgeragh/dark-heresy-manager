import { uiTextLabel, uiLinedCell, uiUnderLabel } from "../styles/editableStyles";
import { colourTextPrimary } from "../styles/colourTokens";
import {
  uiTextSizeSmall,
  uiTextSizeStatCaptionFit,
  uiTextSizeStatValueFit,
} from "../styles/textSizeStyles";
import { uiLineName, uiLineStatValue } from "../styles/typographyStyles";

import { uiValueBoxMinWidth } from "../styles/sizeStyles";
import { uiTinyBoxPadding } from "../styles/paddingStyles";
interface StatChipProps {
  label: string;
  value: string | number;
  valueColour?: string;
}

interface StatChipBaseProps extends StatChipProps {
  size: "sm" | "md";
}

function StatChipBase({ label, value, size, valueColour = colourTextPrimary }: StatChipBaseProps) {
  const displayValue = value === "" || value === null || value === undefined ? "—" : value;

  if (size === "sm") {
    return (
      <div
        className={`${uiLinedCell} flex ${uiValueBoxMinWidth} flex-col items-center px-[clamp(2px,1vw,6px)] py-0.5 lg:px-1.5 [&>span:last-child]:max-w-full [&>span:last-child]:whitespace-nowrap [&>span:last-child]:text-center ${uiTextSizeStatValueFit} ${uiLineStatValue}`}
      >
        <span
          className={`${uiTextLabel} max-w-full whitespace-nowrap text-center ${uiTextSizeStatCaptionFit} ${uiLineName}`}
        >
          {label}
        </span>
        <span className={`${uiTextSizeSmall} ${valueColour} ${uiUnderLabel}`}>{displayValue}</span>
      </div>
    );
  }

  return (
    <div
      className={`${uiLinedCell} flex flex-col items-center ${uiTinyBoxPadding} ${uiValueBoxMinWidth}`}
    >
      <span className={uiTextLabel}>{label}</span>
      <span className={`${uiTextSizeSmall} ${valueColour} ${uiUnderLabel}`}>{displayValue}</span>
    </div>
  );
}

export function StatChip(props: StatChipProps) {
  return <StatChipBase {...props} size="md" />;
}

export function NestedStatChip(props: StatChipProps) {
  return <StatChipBase {...props} size="sm" />;
}
