import type { ReactNode } from "react";
import { Button } from "../../../ui/buttons/Button";
import {
  uiSectionShell,
  uiSplitRow,
  uiTextPlaceholder,
  uiUnderLabel,
} from "../../../ui/styles/editableStyles";
import { FormLabel } from "../../../ui/forms/FormLabel";
import { uiTextSizeBody } from "../../../ui/styles/textSizeStyles";
import { uiFieldPaddingLarge, uiChipControlPadding } from "../../../ui/styles/paddingStyles";

import { uiTouchHeight } from "../../../ui/styles/sizeStyles";
import { uiGapPair } from "../../../ui/styles/gapStyles";
interface BackgroundPickerFieldProps {
  label: string;
  selected: boolean;
  value: ReactNode;
  emptyText: string;
  showAction: boolean;
  disabled: boolean;
  onClick: () => void;
  info?: ReactNode;
  /** Smaller box/text: for short single-word values in narrow grid cells. */
  compact?: boolean;
}

export function BackgroundPickerField({
  label,
  selected,
  value,
  emptyText,
  showAction,
  disabled,
  onClick,
  info,
  compact = false,
}: BackgroundPickerFieldProps) {
  return (
    <div className="flex flex-col">
      <div className={uiSplitRow}>
        <div className={`flex min-w-0 items-center ${uiGapPair}`}>
          <FormLabel as="span">{label}</FormLabel>
          {info}
        </div>
        {showAction && (
          <Button
            size="xs"
            disabled={disabled}
            onClick={onClick}
            aria-label={`${selected ? "Change" : "Select"} ${label}`}
            className="shrink-0"
          >
            {selected ? "Change" : "Select"}
          </Button>
        )}
      </div>
      <div className={`${uiUnderLabel} ${uiSectionShell} overflow-hidden`}>
        <div
          className={
            compact
              ? `${uiTouchHeight} ${uiChipControlPadding}`
              : `${uiTouchHeight} ${uiFieldPaddingLarge}`
          }
        >
          <div
            className={`min-w-0 ${compact ? uiTextSizeBody : ""} ${selected ? "" : uiTextPlaceholder}`}
          >
            {selected ? value : emptyText}
          </div>
        </div>
      </div>
    </div>
  );
}
